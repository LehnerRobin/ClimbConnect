using System.ComponentModel.DataAnnotations;

namespace ClimbConnect.API.Dtos;

/// <summary>Token aus dem Bestätigungs-Link (#243).</summary>
public record ConfirmEmailDto([Required] [MaxLength(200)] string Token);

/// <summary>Bestätigungs-Mail erneut anfordern (#243).</summary>
public record ResendConfirmationDto([Required] [EmailAddress] [StringLength(200)] string Email);

/// <summary>„Passwort vergessen“: Adresse, an die – falls registriert – der Rücksetz-Link geht (#435).</summary>
public record ForgotPasswordDto([Required] [EmailAddress] [StringLength(200)] string Email);

/// <summary>Neues Passwort mit dem Token aus dem Rücksetz-Link (#435).</summary>
public record ResetPasswordDto(
    [Required] [MaxLength(200)] string Token,
    [Required] [StringLength(200, MinimumLength = 8)] string NewPassword);
