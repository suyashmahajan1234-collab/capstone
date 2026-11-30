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
[Authorize]
public class BookingsController : ControllerBase
{
    private readonly AppDbContext _db;

    public BookingsController(AppDbContext db)
    {
        _db = db;
    }

    [HttpPost]
    public async Task<ActionResult<BookingDto>> CreateBooking(CreateBookingRequest request)
    {
        var userId = GetCurrentUserId();

        await using var transaction = await _db.Database.BeginTransactionAsync();

        var ev = await _db.Events.FirstOrDefaultAsync(e => e.Id == request.EventId);
        if (ev is null)
            return NotFound(new { message = "Event not found." });

        if (ev.Status != EventStatus.Published)
            return BadRequest(new { message = "Only published events are open for registration." });

        if (ev.RegistrationDeadline.HasValue && DateTime.UtcNow > ev.RegistrationDeadline.Value)
            return BadRequest(new { message = "Registration deadline for this event has passed." });

        if (ev.EndDateTime < DateTime.UtcNow)
            return BadRequest(new { message = "Registration is closed because this event has already ended." });

        var alreadyRegistered = await _db.Bookings.AnyAsync(b =>
            b.EventId == request.EventId &&
            b.UserId == userId &&
            b.Status == BookingStatus.Confirmed);

        if (alreadyRegistered)
            return Conflict(new { message = "Duplicate registration blocked: you already hold a confirmed seat for this event." });

        var confirmedCount = await _db.Bookings.CountAsync(b =>
            b.EventId == request.EventId &&
            b.Status == BookingStatus.Confirmed);

        if (confirmedCount >= ev.Capacity)
            return Conflict(new { message = "This event is at full capacity. No seats are available." });

        var code = $"XYZ-{DateTime.UtcNow:yyyy}-{Random.Shared.Next(1000, 9999)}";
        while (await _db.Bookings.AnyAsync(b => b.BookingCode == code))
        {
            code = $"XYZ-{DateTime.UtcNow:yyyy}-{Random.Shared.Next(1000, 9999)}";
        }

        var booking = new Booking
        {
            BookingCode = code,
            EventId = request.EventId,
            UserId = userId,
            Status = BookingStatus.Confirmed,
            BookedAt = DateTime.UtcNow,
            Notes = request.Notes?.Trim() ?? string.Empty
        };

        _db.Bookings.Add(booking);
        await _db.SaveChangesAsync();
        await transaction.CommitAsync();

        var created = await _db.Bookings
            .Include(b => b.Event)
            .Include(b => b.User)
            .FirstAsync(b => b.Id == booking.Id);

        return CreatedAtAction(nameof(GetMyBookings), ToDto(created));
    }

    [HttpGet("my")]
    public async Task<ActionResult<List<BookingDto>>> GetMyBookings()
    {
        var userId = GetCurrentUserId();
        var bookings = await _db.Bookings
            .Include(b => b.Event)
            .Include(b => b.User)
            .Where(b => b.UserId == userId)
            .OrderByDescending(b => b.BookedAt)
            .ToListAsync();

        return Ok(bookings.Select(ToDto).ToList());
    }

    [Authorize(Roles = "SuperAdmin,EventOrganiser")]
    [HttpGet("event/{eventId:int}")]
    public async Task<ActionResult<List<BookingDto>>> GetEventRoster(int eventId)
    {
        var userId = GetCurrentUserId();
        var isAdmin = User.IsInRole(nameof(UserRole.SuperAdmin));

        var ev = await _db.Events.FindAsync(eventId);
        if (ev is null) return NotFound();
        if (!isAdmin && ev.CreatedByUserId != userId) return Forbid();

        var bookings = await _db.Bookings
            .Include(b => b.Event)
            .Include(b => b.User)
            .Where(b => b.EventId == eventId)
            .OrderBy(b => b.Status)
            .ThenByDescending(b => b.BookedAt)
            .ToListAsync();

        return Ok(bookings.Select(ToDto).ToList());
    }

    [HttpPost("{id:int}/cancel")]
    public async Task<ActionResult<BookingDto>> CancelBooking(int id)
    {
        var userId = GetCurrentUserId();
        var isAdmin = User.IsInRole(nameof(UserRole.SuperAdmin));
        var isOrganiser = User.IsInRole(nameof(UserRole.EventOrganiser));

        var booking = await _db.Bookings
            .Include(b => b.Event)
            .Include(b => b.User)
            .FirstOrDefaultAsync(b => b.Id == id);

        if (booking is null) return NotFound();

        var canManageEvent = isAdmin || (isOrganiser && booking.Event.CreatedByUserId == userId);
        if (booking.UserId != userId && !canManageEvent)
            return Forbid();

        if (booking.Status == BookingStatus.Cancelled)
            return BadRequest(new { message = "This booking is already cancelled." });

        booking.Status = BookingStatus.Cancelled;
        booking.CancelledAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();

        return Ok(ToDto(booking));
    }

    private int GetCurrentUserId()
    {
        return int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    }

    private static BookingDto ToDto(Booking b) =>
        new(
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
        );
}
