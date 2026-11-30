using System.ComponentModel.DataAnnotations;
using XYZEvents.Api.Models;

namespace XYZEvents.Api.DTOs;

public record EventDto(
    int Id,
    string Title,
    string Description,
    string Category,
    string Venue,
    DateTime StartDateTime,
    DateTime EndDateTime,
    DateTime? RegistrationDeadline,
    string BannerUrl,
    int Capacity,
    int ConfirmedCount,
    int CancelledCount,
    int AvailableSeats,
    string Status,
    int CreatedByUserId,
    string CreatedByName,
    string CreatedByEmail,
    string CreatedByDepartment,
    DateTime CreatedAt,
    DateTime UpdatedAt,
    bool IsCurrentUserRegistered,
    int? CurrentUserBookingId
);

public record CreateEventRequest(
    [Required, MaxLength(160)] string Title,
    [Required, MaxLength(2000)] string Description,
    [Required, MaxLength(60)] string Category,
    [Required, MaxLength(200)] string Venue,
    [Required] DateTime StartDateTime,
    [Required] DateTime EndDateTime,
    [Required] DateTime RegistrationDeadline,
    [MaxLength(500)] string? BannerUrl,
    [Range(1, 100000)] int Capacity,
    EventStatus Status = EventStatus.Draft
);

public record UpdateEventRequest(
    [Required, MaxLength(160)] string Title,
    [Required, MaxLength(2000)] string Description,
    [Required, MaxLength(60)] string Category,
    [Required, MaxLength(200)] string Venue,
    [Required] DateTime StartDateTime,
    [Required] DateTime EndDateTime,
    [Required] DateTime RegistrationDeadline,
    [MaxLength(500)] string? BannerUrl,
    [Range(1, 100000)] int Capacity,
    EventStatus Status
);
