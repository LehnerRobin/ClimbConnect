using System.ComponentModel.DataAnnotations;

namespace ClimbConnect.API.Dtos;

/// <summary>Token aus dem Bestätigungs-Link (#243).</summary>
public record ConfirmEmailDto([Required] [MaxLength(200)] string Token);

/// <summary>Bestätigungs-Mail erneut anfordern (#243).</summary>
public record ResendConfirmationDto([Required] [EmailAddress] [StringLength(200)] string Email);
