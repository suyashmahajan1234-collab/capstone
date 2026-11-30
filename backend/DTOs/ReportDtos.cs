namespace XYZEvents.Api.DTOs;

public record DashboardSummaryDto(
    int TotalEvents,
    int PublishedEvents,
    int DraftEvents,
    int CancelledEvents,
    int CompletedEvents,
    int UpcomingPublishedEvents,
    int TotalCapacity,
    int TotalConfirmedBookings,
    int TotalCancelledBookings,
    double OverallUtilizationPercent,
    int TotalUsers
);

public record EventReportRowDto(
    int EventId,
    string Title,
    string Category,
    string Venue,
    DateTime StartDateTime,
    DateTime? RegistrationDeadline,
    string Status,
    int OrganiserId,
    string OrganiserName,
    string OrganiserEmail,
    string OrganiserDepartment,
    int Capacity,
    int ConfirmedBookings,
    int CancelledBookings,
    int AvailableSeats,
    double UtilizationPercent
);

public record ReportsResponseDto(
    DashboardSummaryDto Summary,
    List<EventReportRowDto> Events
);
