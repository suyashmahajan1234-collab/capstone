using Microsoft.EntityFrameworkCore;
using XYZEvents.Api.Models;

namespace XYZEvents.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<User> Users => Set<User>();
    public DbSet<Event> Events => Set<Event>();
    public DbSet<Booking> Bookings => Set<Booking>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<User>(entity =>
        {
            entity.HasIndex(u => u.Email).IsUnique();
            entity.Property(u => u.FullName).HasMaxLength(120).IsRequired();
            entity.Property(u => u.Email).HasMaxLength(180).IsRequired();
            entity.Property(u => u.Department).HasMaxLength(100);
        });

        modelBuilder.Entity<Event>(entity =>
        {
            entity.Property(e => e.Title).HasMaxLength(160).IsRequired();
            entity.Property(e => e.Category).HasMaxLength(60).IsRequired();
            entity.Property(e => e.Venue).HasMaxLength(200).IsRequired();
            entity.HasOne(e => e.CreatedByUser)
                  .WithMany(u => u.CreatedEvents)
                  .HasForeignKey(e => e.CreatedByUserId)
                  .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<Booking>(entity =>
        {
            entity.HasIndex(b => b.BookingCode).IsUnique();
            entity.HasIndex(b => new { b.EventId, b.UserId })
                  .IsUnique()
                  .HasFilter("\"Status\" = 0");

            entity.HasOne(b => b.Event)
                  .WithMany(e => e.Bookings)
                  .HasForeignKey(b => b.EventId)
                  .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(b => b.User)
                  .WithMany(u => u.Bookings)
                  .HasForeignKey(b => b.UserId)
                  .OnDelete(DeleteBehavior.Cascade);
        });
    }
}
