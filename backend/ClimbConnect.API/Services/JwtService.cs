using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using ClimbConnect.API.Models;
using Microsoft.IdentityModel.Tokens;

namespace ClimbConnect.API.Services;

/// <summary>
/// Erstellt JWT-Tokens für eingeloggte User.
/// </summary>
public class JwtService
{
    private readonly IConfiguration _config;

    public JwtService(IConfiguration config)
    {
        _config = config;
    }

    /// <summary>
    /// Generiert einen signierten JWT-Token mit UserId, Username und Rolle.
    /// </summary>
    public string GenerateToken(User user)
    {
        var key     = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_config["Jwt:Key"]!));
        var creds   = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
        var expiry  = DateTime.UtcNow.AddHours(double.Parse(_config["Jwt:ExpiryHours"]!));

        var claims = new[]
        {
            new Claim(JwtRegisteredClaimNames.Sub,   user.Id.ToString()),
            new Claim(JwtRegisteredClaimNames.Email, user.Email),
            new Claim("username",                    user.Username),
            new Claim(ClaimTypes.Role,               user.Role),
            // Ausstellungszeitpunkt – damit nach „Passwort vergessen“ ältere Anmeldungen ungültig werden (#435)
            new Claim(JwtRegisteredClaimNames.Iat,
                      DateTimeOffset.UtcNow.ToUnixTimeSeconds().ToString(), ClaimValueTypes.Integer64)
        };

        var token = new JwtSecurityToken(
            issuer:             _config["Jwt:Issuer"],
            audience:           _config["Jwt:Audience"],
            claims:             claims,
            expires:            expiry,
            signingCredentials: creds
        );

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}
