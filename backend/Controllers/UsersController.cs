using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using XYZEvents.Api.Data;
using XYZEvents.Api.DTOs;
using XYZEvents.Api.Models;

namespace XYZEvents.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "SuperAdmin")]
public class UsersController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly PasswordHasher<User> _hasher = new();

    public UsersController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<ActionResult<List<UserSummaryDto>>> GetUsers()
    {
        var users = await _db.Users
            .OrderByDescending(u => u.Role)
            .ThenBy(u => u.FullName)
            .Select(u => new UserSummaryDto(u.Id, u.FullName, u.Email, u.Role.ToString(), u.Department, u.CreatedAt))
            .ToListAsync();

        return Ok(users);
    }

    [HttpPost]
    public async Task<ActionResult<UserSummaryDto>> CreateUser(CreateUserRequest request)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        if (await _db.Users.AnyAsync(u => u.Email == email))
        {
            return Conflict(new { message = "Email is already registered." });
        }

        var user = new User
        {
            FullName = request.FullName.Trim(),
            Email = email,
            Role = request.Role,
            Department = request.Department?.Trim() ?? "Operations"
        };
        user.PasswordHash = _hasher.HashPassword(user, request.Password);

        _db.Users.Add(user);
        await _db.SaveChangesAsync();

        return Ok(new UserSummaryDto(user.Id, user.FullName, user.Email, user.Role.ToString(), user.Department, user.CreatedAt));
    }

    [HttpPatch("{id:int}/role")]
    public async Task<ActionResult<UserSummaryDto>> UpdateRole(int id, UpdateUserRoleRequest request)
    {
        var currentUserId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var user = await _db.Users.FindAsync(id);
        if (user is null) return NotFound();

        if (user.Id == currentUserId && request.Role != UserRole.SuperAdmin)
        {
            return BadRequest(new { message = "You cannot demote your own Super Admin account." });
        }

        user.Role = request.Role;
        await _db.SaveChangesAsync();

        return Ok(new UserSummaryDto(user.Id, user.FullName, user.Email, user.Role.ToString(), user.Department, user.CreatedAt));
    }
}
