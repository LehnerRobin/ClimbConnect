using System.Globalization;
using System.Net;
using System.Net.NetworkInformation;
using System.Net.Sockets;

namespace ClimbConnect.API.Services;

/// <summary>Prüft, ob eine E-Mail-Domain überhaupt Mails empfangen kann (#243).</summary>
public interface IEmailDomainChecker
{
    /// <summary>
    /// false nur, wenn sicher ist, dass die Domain keine Mails annimmt (z. B. Tippfehler wie "gmial.com").
    /// Ist der DNS-Server nicht erreichbar, lieber true – die Bestätigungs-Mail prüft ohnehin nochmal.
    /// </summary>
    Task<bool> CanReceiveMailAsync(string domain, CancellationToken ct = default);
}

/// <summary>
/// Fragt per DNS nach MX-Einträgen (ersatzweise A-Einträgen – laut RFC 5321 nimmt dann der Host
/// selbst Mails an). Eigene, minimale DNS-Abfrage über UDP, damit kein zusätzliches Paket nötig ist.
/// </summary>
public class DnsEmailDomainChecker(ILogger<DnsEmailDomainChecker> logger) : IEmailDomainChecker
{
    private const ushort TypeA  = 1;
    private const ushort TypeMx = 15;
    private static readonly TimeSpan Timeout = TimeSpan.FromSeconds(3);

    /// <inheritdoc />
    public async Task<bool> CanReceiveMailAsync(string domain, CancellationToken ct = default)
    {
        domain = domain.Trim().TrimEnd('.').ToLowerInvariant();
        if (domain.Length == 0 || !domain.Contains('.')) return false;

        var server = DnsServer();
        if (server is null) return true;

        try
        {
            var mx = await QueryAsync(server, domain, TypeMx, ct);
            if (mx == DnsResult.Found) return true;
            if (mx == DnsResult.NoDomain) return false;
            // Kein MX: nimmt der Host selbst Mails an (A-Eintrag)?
            return await QueryAsync(server, domain, TypeA, ct) == DnsResult.Found;
        }
        catch (Exception ex) when (ex is SocketException or OperationCanceledException or TimeoutException)
        {
            logger.LogWarning("DNS-Prüfung für {Domain} nicht möglich: {Message}", domain, ex.Message);
            return true;
        }
    }

    /// <summary>Ergebnis einer Abfrage.</summary>
    public enum DnsResult { Found, Empty, NoDomain }

    /// <summary>Erster DNS-Server des Rechners (unter Linux/Docker aus /etc/resolv.conf).</summary>
    private static IPAddress? DnsServer() =>
        NetworkInterface.GetAllNetworkInterfaces()
            .Where(n => n.OperationalStatus == OperationalStatus.Up)
            .SelectMany(n => n.GetIPProperties().DnsAddresses)
            .FirstOrDefault(a => a.AddressFamily == AddressFamily.InterNetwork);

    private static async Task<DnsResult> QueryAsync(IPAddress server, string domain, ushort type, CancellationToken ct)
    {
        using var udp = new UdpClient(AddressFamily.InterNetwork);
        var query = BuildQuery(domain, type, (ushort)Random.Shared.Next(ushort.MaxValue));
        await udp.SendAsync(query, new IPEndPoint(server, 53), ct);

        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(ct);
        timeout.CancelAfter(Timeout);
        var answer = await udp.ReceiveAsync(timeout.Token);
        return ParseAnswer(answer.Buffer);
    }

    /// <summary>Baut eine DNS-Anfrage (RFC 1035): Kopf, Name in Labels, Typ, Klasse IN.</summary>
    public static byte[] BuildQuery(string domain, ushort type, ushort id)
    {
        var bytes = new List<byte> { (byte)(id >> 8), (byte)id, 0x01, 0x00, 0, 1, 0, 0, 0, 0, 0, 0 };
        foreach (var label in domain.Split('.'))
        {
            var ascii = System.Text.Encoding.ASCII.GetBytes(new IdnMapping().GetAscii(label));
            bytes.Add((byte)ascii.Length);
            bytes.AddRange(ascii);
        }
        bytes.AddRange(new byte[] { 0, (byte)(type >> 8), (byte)type, 0, 1 });
        return bytes.ToArray();
    }

    /// <summary>Wertet nur den Kopf aus: Fehlercode 3 = Domain gibt es nicht, sonst Anzahl Antworten.</summary>
    public static DnsResult ParseAnswer(byte[] buffer)
    {
        if (buffer.Length < 12) return DnsResult.Empty;
        var rcode   = buffer[3] & 0x0F;
        var answers = (buffer[6] << 8) | buffer[7];
        if (rcode == 3) return DnsResult.NoDomain;
        return answers > 0 ? DnsResult.Found : DnsResult.Empty;
    }
}
