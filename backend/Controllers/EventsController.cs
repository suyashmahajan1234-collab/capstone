using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using XYZEvents.Api.Data;
using XYZEvents.Api.DTOs;
using XYZEvents.Api.Models;

namespace XYZEvents.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class EventsController : ControllerBase
{
    private readonly AppDbContext _db;

    public EventsController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<ActionResult<List<EventDto>>> GetEvents(
        [FromQuery] string? search,
        [FromQuery] string? category,
        [FromQuery] string? status,
        [FromQuery] bool manageOnly = false)
    {
        var userId = GetCurrentUserId();
        var role = User.FindFirstValue(ClaimTypes.Role);
        var isAdmin = role == nameof(UserRole.SuperAdmin);
        var isOrganiser = role == nameof(UserRole.EventOrganiser);

        var query = _db.Events
            .Include(e => e.CreatedByUser)
            .Include(e => e.Bookings)
            .AsQueryable();

        if (manageOnly && (isAdmin || isOrganiser))
        {
            if (isOrganiser && userId.HasValue)
            {
                query = query.Where(e => e.CreatedByUserId == userId.Value);
            }
        }
        else if (!isAdmin && !isOrganiser)
        {
            query = query.Where(e => e.Status == EventStatus.Published);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLower();
            query = query.Where(e =>
                e.Title.ToLower().Contains(term) ||
                e.Venue.ToLower().Contains(term) ||
                e.Description.ToLower().Contains(term));
        }

        if (!string.IsNullOrWhiteSpace(category) && category != "All")
        {
            query = query.Where(e => e.Category == category);
        }

        if (!string.IsNullOrWhiteSpace(status) && Enum.TryParse<EventStatus>(status, true, out var parsedStatus))
        {
            if (isAdmin || isOrganiser || parsedStatus == EventStatus.Published)
            {
                query = query.Where(e => e.Status == parsedStatus);
            }
        }

        var events = await query
            .OrderBy(e => e.StartDateTime)
            .ToListAsync();

        return Ok(events.Select(e => ToDto(e, userId)).ToList());
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<EventDto>> GetEvent(int id)
    {
        var userId = GetCurrentUserId();
        var role = User.FindFirstValue(ClaimTypes.Role);
        var isManager = role == nameof(UserRole.SuperAdmin) || role == nameof(UserRole.EventOrganiser);

        var ev = await _db.Events
            .Include(e => e.CreatedByUser)
            .Include(e => e.Bookings)
            .FirstOrDefaultAsync(e => e.Id == id);

        if (ev is null) return NotFound();
        if (!isManager && ev.Status != EventStatus.Published) return Forbid();

        return Ok(ToDto(ev, userId));
    }

    [Authorize(Roles = "SuperAdmin,EventOrganiser")]
    [HttpPost]
    public async Task<ActionResult<EventDto>> CreateEvent(CreateEventRequest request)
    {
        var now = DateTime.UtcNow;
        if (request.StartDateTime <= now)
        {
            return BadRequest(new { message = "Event start date and time must be in the future." });
        }

        if (request.EndDateTime <= request.StartDateTime)
        {
            return BadRequest(new { message = "End date/time must be after start date/time." });
        }

        if (request.RegistrationDeadline <= now)
        {
            return BadRequest(new { message = "Registration deadline must be in the future." });
        }

        if (request.RegistrationDeadline > request.StartDateTime)
        {
            return BadRequest(new { message = "Registration deadline cannot be after the event start date/time." });
        }

        var userId = GetCurrentUserId()!.Value;
        var ev = new Event
        {
            Title = request.Title.Trim(),
            Description = request.Description.Trim(),
            Category = request.Category.Trim(),
            Venue = request.Venue.Trim(),
            StartDateTime = request.StartDateTime,
            EndDateTime = request.EndDateTime,
            RegistrationDeadline = request.RegistrationDeadline,
            BannerUrl = request.BannerUrl?.Trim() ?? string.Empty,
            Capacity = request.Capacity,
            Status = request.Status,
            CreatedByUserId = userId,
            CreatedAt = now,
            UpdatedAt = now
        };

        _db.Events.Add(ev);
        await _db.SaveChangesAsync();

        await _db.Entry(ev).Reference(e => e.CreatedByUser).LoadAsync();
        return CreatedAtAction(nameof(GetEvent), new { id = ev.Id }, ToDto(ev, userId));
    }

    [Authorize(Roles = "SuperAdmin,EventOrganiser")]
    [HttpPut("{id:int}")]
    public async Task<ActionResult<EventDto>> UpdateEvent(int id, UpdateEventRequest request)
    {
        var now = DateTime.UtcNow;
        var userId = GetCurrentUserId()!.Value;
        var isAdmin = User.IsInRole(nameof(UserRole.SuperAdmin));

        var ev = await _db.Events
            .Include(e => e.CreatedByUser)
            .Include(e => e.Bookings)
            .FirstOrDefaultAsync(e => e.Id == id);

        if (ev is null) return NotFound();
        if (!isAdmin && ev.CreatedByUserId != userId) return Forbid();

        if (request.StartDateTime != ev.StartDateTime && request.StartDateTime <= now && request.Status != EventStatus.Completed)
        {
            return BadRequest(new { message = "Updated event start date and time cannot be in the past." });
        }

        if (request.EndDateTime <= request.StartDateTime)
        {
            return BadRequest(new { message = "End date/time must be after start date/time." });
        }

        if (request.RegistrationDeadline > request.StartDateTime)
        {
            return BadRequest(new { message = "Registration deadline cannot be after the event start date/time." });
        }

        if (request.RegistrationDeadline != ev.RegistrationDeadline && request.RegistrationDeadline <= now && request.Status != EventStatus.Completed)
        {
            return BadRequest(new { message = "Updated registration deadline cannot be in the past." });
        }

        var confirmedCount = ev.Bookings.Count(b => b.Status == BookingStatus.Confirmed);
        if (request.Capacity < confirmedCount)
        {
            return BadRequest(new
            {
                message = $"Capacity cannot be reduced below the {confirmedCount} confirmed bookings."
            });
        }

        ev.Title = request.Title.Trim();
        ev.Description = request.Description.Trim();
        ev.Category = request.Category.Trim();
        ev.Venue = request.Venue.Trim();
        ev.StartDateTime = request.StartDateTime;
        ev.EndDateTime = request.EndDateTime;
        ev.RegistrationDeadline = request.RegistrationDeadline;
        ev.BannerUrl = request.BannerUrl?.Trim() ?? string.Empty;
        ev.Capacity = request.Capacity;
        ev.Status = request.Status;
        ev.UpdatedAt = now;

        await _db.SaveChangesAsync();
        return Ok(ToDto(ev, userId));
    }

    [Authorize(Roles = "SuperAdmin,EventOrganiser")]
    [HttpPatch("{id:int}/status")]
    public async Task<ActionResult<EventDto>> UpdateStatus(int id, [FromBody] EventStatus status)
    {
        var userId = GetCurrentUserId()!.Value;
        var isAdmin = User.IsInRole(nameof(UserRole.SuperAdmin));

        var ev = await _db.Events
            .Include(e => e.CreatedByUser)
            .Include(e => e.Bookings)
            .FirstOrDefaultAsync(e => e.Id == id);

        if (ev is null) return NotFound();
        if (!isAdmin && ev.CreatedByUserId != userId) return Forbid();

        ev.Status = status;
        ev.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();

        return Ok(ToDto(ev, userId));
    }

    [Authorize(Roles = "SuperAdmin,EventOrganiser")]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteEvent(int id)
    {
        var userId = GetCurrentUserId()!.Value;
        var isAdmin = User.IsInRole(nameof(UserRole.SuperAdmin));

        var ev = await _db.Events.FindAsync(id);
        if (ev is null) return NotFound();
        if (!isAdmin && ev.CreatedByUserId != userId) return Forbid();

        _db.Events.Remove(ev);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    private int? GetCurrentUserId()
    {
        var raw = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return int.TryParse(raw, out var id) ? id : null;
    }

    private static EventDto ToDto(Event e, int? currentUserId)
    {
        var confirmedCount = e.Bookings.Count(b => b.Status == BookingStatus.Confirmed);
        var cancelledCount = e.Bookings.Count(b => b.Status == BookingStatus.Cancelled);
        var userBooking = currentUserId.HasValue
            ? e.Bookings.FirstOrDefault(b => b.UserId == currentUserId.Value && b.Status == BookingStatus.Confirmed)
            : null;

        return new EventDto(
            e.Id,
            e.Title,
            e.Description,
            e.Category,
            e.Venue,
            e.StartDateTime,
            e.EndDateTime,
            e.RegistrationDeadline,
            e.BannerUrl,
            e.Capacity,
            confirmedCount,
            cancelledCount,
            Math.Max(0, e.Capacity - confirmedCount),
            e.Status.ToString(),
            e.CreatedByUserId,
            e.CreatedByUser?.FullName ?? "Unknown",
            e.CreatedByUser?.Email ?? string.Empty,
            e.CreatedByUser?.Department ?? string.Empty,
            e.CreatedAt,
            e.UpdatedAt,
            userBooking is not null,
            userBooking?.Id
        );
    }
}
