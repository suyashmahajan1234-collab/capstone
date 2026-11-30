using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using XYZEvents.Api.Data;
using XYZEvents.Api.DTOs;
using XYZEvents.Api.Models;

namespace XYZEvents.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "SuperAdmin,EventOrganiser")]
public class ReportsController : ControllerBase
{
    private readonly AppDbContext _db;

    public ReportsController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet("dashboard")]
    public async Task<ActionResult<ReportsResponseDto>> GetDashboard()
    {
        var report = await BuildReportAsync();
        return Ok(report);
    }

    [HttpGet("participants")]
    public async Task<ActionResult<List<BookingDto>>> GetAllParticipantBookings([FromQuery] int? eventId)
    {
        var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var isAdmin = User.IsInRole(nameof(UserRole.SuperAdmin));

        var query = _db.Bookings
            .Include(b => b.Event)
            .Include(b => b.User)
            .AsQueryable();

        if (!isAdmin)
        {
            query = query.Where(b => b.Event.CreatedByUserId == userId);
        }

        if (eventId.HasValue)
        {
            query = query.Where(b => b.EventId == eventId.Value);
        }

        var bookings = await query
            .OrderByDescending(b => b.BookedAt)
            .Select(b => new BookingDto(
                b.Id,
                b.BookingCode,
                b.EventId,
                b.Event.Title,
                b.Event.Category,
                b.Event.Venue,
                b.Event.StartDateTime,
                b.Event.EndDateTime,
                b.Event.Status.ToString(),
                b.UserId,
                b.User.FullName,
                b.User.Email,
                b.User.Department,
                b.Status.ToString(),
                b.BookedAt,
                b.CancelledAt,
                b.Notes
            ))
            .ToListAsync();

        return Ok(bookings);
    }

    [HttpGet("export")]
    public async Task<IActionResult> ExportCsv()
    {
        var report = await BuildReportAsync();
        var sb = new StringBuilder();
        sb.AppendLine("EventId,Title,Category,Venue,StartDateTime,RegistrationDeadline,Status,OrganiserName,OrganiserEmail,OrganiserDepartment,Capacity,Confirmed,Cancelled,AvailableSeats,UtilizationPercent");

        foreach (var row in report.Events)
        {
            sb.AppendLine(string.Join(",",
                row.EventId,
                CsvEscape(row.Title),
                CsvEscape(row.Category),
                CsvEscape(row.Venue),
                row.StartDateTime.ToString("yyyy-MM-dd HH:mm"),
                row.RegistrationDeadline?.ToString("yyyy-MM-dd HH:mm") ?? "",
                row.Status,
                CsvEscape(row.OrganiserName),
                CsvEscape(row.OrganiserEmail),
                CsvEscape(row.OrganiserDepartment),
                row.Capacity,
                row.ConfirmedBookings,
                row.CancelledBookings,
                row.AvailableSeats,
                row.UtilizationPercent
            ));
        }

        var bytes = Encoding.UTF8.GetBytes(sb.ToString());
        return File(bytes, "text/csv", $"xyz-events-report-{DateTime.UtcNow:yyyyMMdd}.csv");
    }

    [HttpGet("export-participants")]
    public async Task<IActionResult> ExportParticipantsCsv()
    {
        var result = await GetAllParticipantBookings(null);
        var rows = (result.Result as OkObjectResult)?.Value as List<BookingDto> ?? new List<BookingDto>();

        var sb = new StringBuilder();
        sb.AppendLine("BookingCode,EventTitle,EventDate,ParticipantName,ParticipantEmail,Department,Status,BookedAt,CancelledAt,Notes");

        foreach (var b in rows)
        {
            sb.AppendLine(string.Join(",",
                CsvEscape(b.BookingCode),
                CsvEscape(b.EventTitle),
                b.EventStartDateTime.ToString("yyyy-MM-dd HH:mm"),
                CsvEscape(b.ParticipantName),
                CsvEscape(b.ParticipantEmail),
                CsvEscape(b.ParticipantDepartment),
                b.Status,
                b.BookedAt.ToString("yyyy-MM-dd HH:mm"),
                b.CancelledAt?.ToString("yyyy-MM-dd HH:mm") ?? "",
                CsvEscape(b.Notes)
            ));
        }

        var bytes = Encoding.UTF8.GetBytes(sb.ToString());
        return File(bytes, "text/csv", $"xyz-participants-{DateTime.UtcNow:yyyyMMdd}.csv");
    }

    private async Task<ReportsResponseDto> BuildReportAsync()
    {
        var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var isAdmin = User.IsInRole(nameof(UserRole.SuperAdmin));

        var query = _db.Events
            .Include(e => e.CreatedByUser)
            .Include(e => e.Bookings)
            .AsQueryable();

        if (!isAdmin)
        {
            query = query.Where(e => e.CreatedByUserId == userId);
        }

        var events = await query.OrderByDescending(e => e.StartDateTime).ToListAsync();
        var now = DateTime.UtcNow;

        var rows = events.Select(e =>
        {
            var confirmed = e.Bookings.Count(b => b.Status == BookingStatus.Confirmed);
            var cancelled = e.Bookings.Count(b => b.Status == BookingStatus.Cancelled);
            var available = Math.Max(0, e.Capacity - confirmed);
            var util = e.Capacity > 0 ? Math.Round(confirmed * 100.0 / e.Capacity, 1) : 0;

            return new EventReportRowDto(
                e.Id,
                e.Title,
                e.Category,
                e.Venue,
                e.StartDateTime,
                e.RegistrationDeadline,
                e.Status.ToString(),
                e.CreatedByUserId,
                e.CreatedByUser?.FullName ?? "Unknown",
                e.CreatedByUser?.Email ?? string.Empty,
                e.CreatedByUser?.Department ?? string.Empty,
                e.Capacity,
                confirmed,
                cancelled,
                available,
                util
            );
        }).ToList();

        var totalCapacity = rows.Where(r => r.Status != nameof(EventStatus.Cancelled)).Sum(r => r.Capacity);
        var totalConfirmed = rows.Sum(r => r.ConfirmedBookings);
        var totalCancelled = rows.Sum(r => r.CancelledBookings);
        var overallUtil = totalCapacity > 0 ? Math.Round(totalConfirmed * 100.0 / totalCapacity, 1) : 0;
        var totalUsers = await _db.Users.CountAsync();

        var summary = new DashboardSummaryDto(
            TotalEvents: events.Count,
            PublishedEvents: events.Count(e => e.Status == EventStatus.Published),
            DraftEvents: events.Count(e => e.Status == EventStatus.Draft),
            CancelledEvents: events.Count(e => e.Status == EventStatus.Cancelled),
            CompletedEvents: events.Count(e => e.Status == EventStatus.Completed),
            UpcomingPublishedEvents: events.Count(e => e.Status == EventStatus.Published && e.StartDateTime >= now),
            TotalCapacity: totalCapacity,
            TotalConfirmedBookings: totalConfirmed,
            TotalCancelledBookings: totalCancelled,
            OverallUtilizationPercent: overallUtil,
            TotalUsers: totalUsers
        );

        return new ReportsResponseDto(summary, rows);
    }

    private static string CsvEscape(string value)
    {
        if (value.Contains(',') || value.Contains('"') || value.Contains('\n'))
        {
            return $"\"{value.Replace("\"", "\"\"")}\"";
        }
        return value;
    }
}
