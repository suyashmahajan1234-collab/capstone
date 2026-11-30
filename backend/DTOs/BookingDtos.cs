using System.ComponentModel.DataAnnotations;

namespace XYZEvents.Api.DTOs;

public record CreateBookingRequest(
    [Required] int EventId,
    [MaxLength(300)] string? Notes
);

public record BookingDto(
    int Id,
    string BookingCode,
    int EventId,
    string EventTitle,
    string EventCategory,
    string EventVenue,
    DateTime EventStartDateTime,
    DateTime EventEndDateTime,
    string EventStatus,
    int UserId,
    string ParticipantName,
    string ParticipantEmail,
    string ParticipantDepartment,
    string Status,
    DateTime BookedAt,
    DateTime? CancelledAt,
    string Notes
);
