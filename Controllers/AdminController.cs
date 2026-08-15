using AsianFoodRestaurant.Api.Data;
using AsianFoodRestaurant.Api.DTOs;
using AsianFoodRestaurant.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AsianFoodRestaurant.Api.Controllers;

[ApiController]
[Route("api/admin")]
[Authorize(Roles = "Admin")]
public class AdminController : ControllerBase
{
    private readonly AppDbContext _db;
    public AdminController(AppDbContext db) => _db = db;

    // GET /api/admin/dashboard  -> admin dashboard page (screen 7)
    [HttpGet("dashboard")]
    public async Task<ActionResult<AdminDashboardDto>> GetDashboard()
    {
        var totalOrders = await _db.Orders.CountAsync();
        var totalSales = await _db.Orders.Where(o => o.Status != OrderStatus.Cancelled).SumAsync(o => (decimal?)o.Total) ?? 0;
        var totalCustomers = await _db.Users.CountAsync(u => u.Role == UserRole.Customer);
        var pendingOrders = await _db.Orders.CountAsync(o =>
            o.Status == OrderStatus.Received || o.Status == OrderStatus.Preparing || o.Status == OrderStatus.Ready);

        var since = DateTime.UtcNow.Date.AddDays(-29);
        var salesByDay = await _db.Orders
            .Where(o => o.PlacedAt >= since && o.Status != OrderStatus.Cancelled)
            .GroupBy(o => o.PlacedAt.Date)
            .Select(g => new { Date = g.Key, Sales = g.Sum(o => o.Total) })
            .ToListAsync();

        var salesOverview = salesByDay
            .Select(x => new DailySalesPointDto { Date = DateOnly.FromDateTime(x.Date), Sales = x.Sales })
            .OrderBy(x => x.Date)
            .ToList();

        var ordersByStatus = await _db.Orders
            .GroupBy(o => o.Status)
            .Select(g => new { Status = g.Key, Count = g.Count() })
            .ToListAsync();

        return Ok(new AdminDashboardDto
        {
            TotalOrders = totalOrders,
            TotalSales = totalSales,
            TotalCustomers = totalCustomers,
            PendingOrders = pendingOrders,
            SalesOverviewThisMonth = salesOverview,
            OrdersOverviewByStatus = ordersByStatus.ToDictionary(x => x.Status.ToString(), x => x.Count)
        });
    }

    // GET /api/admin/customers
    [HttpGet("customers")]
    public async Task<IActionResult> GetCustomers()
    {
        var customers = await _db.Users
            .Where(u => u.Role == UserRole.Customer)
            .OrderByDescending(u => u.CreatedAt)
            .Select(u => new { u.Id, u.FullName, u.Email, u.Phone, u.Address, u.CreatedAt, u.IsActive })
            .ToListAsync();

        return Ok(customers);
    }

    // GET /api/admin/salesmen
    [HttpGet("salesmen")]
    public async Task<IActionResult> GetSalesmen()
    {
        var salesmen = await _db.Users
            .Where(u => u.Role == UserRole.Salesman)
            .Select(u => new { u.Id, u.FullName, u.Email, u.Phone, u.IsActive })
            .ToListAsync();

        return Ok(salesmen);
    }

    // POST /api/admin/salesmen  -> create a salesman account
    [HttpPost("salesmen")]
    public async Task<IActionResult> CreateSalesman(RegisterDto dto)
    {
        if (await _db.Users.AnyAsync(u => u.Email == dto.Email))
            return Conflict(new { message = "An account with this email already exists." });

        var user = new User
        {
            FullName = dto.FullName,
            Email = dto.Email,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password),
            Phone = dto.Phone,
            Address = dto.Address,
            Role = UserRole.Salesman
        };

        _db.Users.Add(user);
        await _db.SaveChangesAsync();
        return Ok(new { user.Id, user.FullName, user.Email });
    }

    // PUT /api/admin/users/{id}/toggle-active
    [HttpPut("users/{id:int}/toggle-active")]
    public async Task<IActionResult> ToggleActive(int id)
    {
        var user = await _db.Users.FindAsync(id);
        if (user is null) return NotFound();

        user.IsActive = !user.IsActive;
        await _db.SaveChangesAsync();
        return Ok(new { user.Id, user.IsActive });
    }
}
