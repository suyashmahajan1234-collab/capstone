using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using XYZEvents.Api.Models;

namespace XYZEvents.Api.Data;

public static class DbSeeder
{
    public static async Task SeedAsync(AppDbContext db)
    {
        await db.Database.EnsureCreatedAsync();
        await EnsureEventColumnsAsync(db);

        if (await db.Users.AnyAsync())
            return;

        var hasher = new PasswordHasher<User>();

        var admin = new User
        {
            FullName = "Ananya Sharma",
            Email = "admin@xyzevents.com",
            Role = UserRole.SuperAdmin,
            Department = "Executive Operations"
        };
        admin.PasswordHash = hasher.HashPassword(admin, "Admin@123");

        var organiser = new User
        {
            FullName = "Rohan Kulkarni",
            Email = "organiser@xyzevents.com",
            Role = UserRole.EventOrganiser,
            Department = "Events & Hospitality"
        };
        organiser.PasswordHash = hasher.HashPassword(organiser, "Organiser@123");

        var participant1 = new User
        {
            FullName = "Meera Nair",
            Email = "participant@xyzevents.com",
            Role = UserRole.Participant,
            Department = "Product Engineering"
        };
        participant1.PasswordHash = hasher.HashPassword(participant1, "Participant@123");

        var participant2 = new User
        {
            FullName = "Vikram Desai",
            Email = "vikram@xyzevents.com",
            Role = UserRole.Participant,
            Department = "Finance & Strategy"
        };
        participant2.PasswordHash = hasher.HashPassword(participant2, "Participant@123");

        var participant3 = new User
        {
            FullName = "Priya Iyer",
            Email = "priya@xyzevents.com",
            Role = UserRole.Participant,
            Department = "People Operations"
        };
        participant3.PasswordHash = hasher.HashPassword(participant3, "Participant@123");

        db.Users.AddRange(admin, organiser, participant1, participant2, participant3);
        await db.SaveChangesAsync();

        var now = DateTime.UtcNow;
        var events = new List<Event>
        {
            new()
            {
                Title = "Annual Leadership & Strategy Offsite 2026",
                Description = "Full-day executive summit covering Q1-Q4 operational roadmap, cross-functional OKRs, and leadership roundtables.",
                Category = "Summit",
                Venue = "Grand Ballroom, Taj Lands End, Mumbai",
                StartDateTime = now.AddDays(10).Date.AddHours(9),
                EndDateTime = now.AddDays(10).Date.AddHours(17),
                RegistrationDeadline = now.AddDays(8).Date.AddHours(18),
                Capacity = 40,
                Status = EventStatus.Published,
                CreatedByUserId = organiser.Id
            },
            new()
            {
                Title = "Cloud Architecture & Resilience Workshop",
                Description = "Hands-on technical workshop on distributed systems, observability, and disaster recovery drills.",
                Category = "Workshop",
                Venue = "Auditorium B, Bengaluru Tech Park",
                StartDateTime = now.AddDays(16).Date.AddHours(10),
                EndDateTime = now.AddDays(16).Date.AddHours(16),
                RegistrationDeadline = now.AddDays(14).Date.AddHours(18),
                Capacity = 25,
                Status = EventStatus.Published,
                CreatedByUserId = organiser.Id
            },
            new()
            {
                Title = "Client Hospitality & Partner Gala",
                Description = "Evening networking dinner and keynote showcase for enterprise partners and key account leads.",
                Category = "Networking",
                Venue = "The Oberoi Courtyard, New Delhi",
                StartDateTime = now.AddDays(24).Date.AddHours(18),
                EndDateTime = now.AddDays(24).Date.AddHours(22),
                RegistrationDeadline = now.AddDays(22).Date.AddHours(18),
                Capacity = 3,
                Status = EventStatus.Published,
                CreatedByUserId = admin.Id
            },
            new()
            {
                Title = "Design Systems & Accessibility Clinic",
                Description = "Interactive review session for product designers and frontend engineers on WCAG compliance and editorial typography.",
                Category = "Training",
                Venue = "Studio 4, Pune Innovation Hub",
                StartDateTime = now.AddDays(32).Date.AddHours(11),
                EndDateTime = now.AddDays(32).Date.AddHours(15),
                RegistrationDeadline = now.AddDays(30).Date.AddHours(18),
                Capacity = 20,
                Status = EventStatus.Draft,
                CreatedByUserId = organiser.Id
            },
            new()
            {
                Title = "Q3 Townhall & Recognition Awards",
                Description = "Company-wide quarterly review and employee excellence awards.",
                Category = "Townhall",
                Venue = "Main Hall, Hyderabad Campus",
                StartDateTime = now.AddDays(-12).Date.AddHours(15),
                EndDateTime = now.AddDays(-12).Date.AddHours(18),
                RegistrationDeadline = now.AddDays(-13).Date.AddHours(18),
                Capacity = 100,
                Status = EventStatus.Completed,
                CreatedByUserId = admin.Id
            }
        };

        db.Events.AddRange(events);
        await db.SaveChangesAsync();

        var bookings = new List<Booking>
        {
            new()
            {
                BookingCode = "XYZ-2026-1001",
                EventId = events[0].Id,
                UserId = participant1.Id,
                Status = BookingStatus.Confirmed,
                BookedAt = now.AddDays(-3),
                Notes = "Vegetarian meal preference"
            },
            new()
            {
                BookingCode = "XYZ-2026-1002",
                EventId = events[0].Id,
                UserId = participant2.Id,
                Status = BookingStatus.Confirmed,
                BookedAt = now.AddDays(-2)
            },
            new()
            {
                BookingCode = "XYZ-2026-1003",
                EventId = events[2].Id,
                UserId = participant2.Id,
                Status = BookingStatus.Confirmed,
                BookedAt = now.AddDays(-1)
            },
            new()
            {
                BookingCode = "XYZ-2026-1004",
                EventId = events[2].Id,
                UserId = participant3.Id,
                Status = BookingStatus.Confirmed,
                BookedAt = now.AddDays(-1)
            },
            new()
            {
                BookingCode = "XYZ-2026-1005",
                EventId = events[4].Id,
                UserId = participant1.Id,
                Status = BookingStatus.Confirmed,
                BookedAt = now.AddDays(-18)
            }
        };

        db.Bookings.AddRange(bookings);
        await db.SaveChangesAsync();
    }

    private static async Task EnsureEventColumnsAsync(AppDbContext db)
    {
        var conn = db.Database.GetDbConnection();
        if (conn.State != System.Data.ConnectionState.Open)
            await conn.OpenAsync();

        var existingCols = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        using (var cmd = conn.CreateCommand())
        {
            cmd.CommandText = "PRAGMA table_info(Events);";
            using var reader = await cmd.ExecuteReaderAsync();
            while (await reader.ReadAsync())
            {
                existingCols.Add(reader.GetString(1));
            }
        }

        if (!existingCols.Contains("RegistrationDeadline"))
        {
            await db.Database.ExecuteSqlRawAsync("ALTER TABLE Events ADD COLUMN RegistrationDeadline TEXT NULL;");
            await db.Database.ExecuteSqlRawAsync("UPDATE Events SET RegistrationDeadline = StartDateTime WHERE RegistrationDeadline IS NULL;");
        }

        if (!existingCols.Contains("BannerUrl"))
        {
            await db.Database.ExecuteSqlRawAsync("ALTER TABLE Events ADD COLUMN BannerUrl TEXT NOT NULL DEFAULT '';");
        }
    }
}
