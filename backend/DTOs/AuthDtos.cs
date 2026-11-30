using System.ComponentModel.DataAnnotations;
using XYZEvents.Api.Models;

namespace XYZEvents.Api.DTOs;

public record RegisterRequest(
    [Required, MaxLength(120)] string FullName,
    [Required, EmailAddress, MaxLength(180)] string Email,
    [Required, MinLength(6), MaxLength(100)] string Password,
    [MaxLength(100)] string? Department,
    UserRole Role = UserRole.Participant
);

public record LoginRequest(
    [Required, EmailAddress] string Email,
    [Required] string Password
);

public record UserSummaryDto(
    int Id,
    string FullName,
    string Email,
    string Role,
    string Department,
    DateTime CreatedAt
);

public record AuthResponse(
    string Token,
    DateTime ExpiresAt,
    UserSummaryDto User
);

public record CreateUserRequest(
    [Required, MaxLength(120)] string FullName,
    [Required, EmailAddress, MaxLength(180)] string Email,
    [Required, MinLength(6), MaxLength(100)] string Password,
    [Required] UserRole Role,
    [MaxLength(100)] string? Department
);

public record UpdateUserRoleRequest(
    [Required] UserRole Role
);
