using System.Security.Claims;
using AsianFoodRestaurant.Api.Data;
using AsianFoodRestaurant.Api.DTOs;
using AsianFoodRestaurant.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AsianFoodRestaurant.Api.Controllers;

[ApiController]
[Route("api/salesman")]
[Authorize(Roles = "Salesman")]
public class SalesmanController : ControllerBase
{
    private readonly AppDbContext _db;
    public SalesmanController(AppDbContext db) => _db = db;

    private int CurrentUserId => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    // GET /api/salesman/dashboard  -> salesman dashboard page (screen 9)
    [HttpGet("dashboard")]
    public async Task<ActionResult<SalesmanDashboardDto>> GetDashboard()
    {
        var today = DateTime.UtcNow.Date;
        var myOrdersQuery = _db.Orders.Include(o => o.OrderItems).Include(o => o.User)
            .Where(o => o.SalesmanId == CurrentUserId);

        var todaysOrders = await myOrdersQuery.CountAsync(o => o.PlacedAt.Date == today);
        var todaysSales = await myOrdersQuery
            .Where(o => o.PlacedAt.Date == today && o.Status != OrderStatus.Cancelled)
            .SumAsync(o => (decimal?)o.Total) ?? 0;

        var pendingOrders = await myOrdersQuery.CountAsync(o =>
            o.Status == OrderStatus.Received || o.Status == OrderStatus.Preparing || o.Status == OrderStatus.Ready
            || o.Status == OrderStatus.OutForDelivery);

        var completedOrders = await myOrdersQuery.CountAsync(o => o.Status == OrderStatus.Delivered);

        var recentOrders = await myOrdersQuery
            .OrderByDescending(o => o.PlacedAt)
            .Take(10)
            .ToListAsync();

        return Ok(new SalesmanDashboardDto
        {
            TodaysOrders = todaysOrders,
            TodaysSales = todaysSales,
            PendingOrders = pendingOrders,
            CompletedOrders = completedOrders,
            RecentOrders = recentOrders.Select(o => new OrderDto
            {
                Id = o.Id,
                OrderNumber = o.OrderNumber,
                CustomerName = o.User?.FullName ?? o.DeliveryFullName,
                Subtotal = o.Subtotal,
                DeliveryCharge = o.DeliveryCharge,
                TaxPercent = o.TaxPercent,
                TaxAmount = o.TaxAmount,
                DiscountAmount = o.DiscountAmount,
                Total = o.Total,
                Status = o.Status,
                PaymentMethod = o.PaymentMethod,
                PaymentStatus = o.PaymentStatus,
                DeliveryAddress = o.DeliveryAddress,
                PlacedAt = o.PlacedAt
            }).ToList()
        });
    }

    // GET /api/salesman/orders  -> orders assigned to the logged-in salesman
    [HttpGet("orders")]
    public async Task<IActionResult> GetMyAssignedOrders()
    {
        var orders = await _db.Orders.Include(o => o.OrderItems).Include(o => o.User)
            .Where(o => o.SalesmanId == CurrentUserId)
            .OrderByDescending(o => o.PlacedAt)
            .ToListAsync();

        return Ok(orders.Select(o => new OrderDto
        {
            Id = o.Id,
            OrderNumber = o.OrderNumber,
            CustomerName = o.User?.FullName ?? o.DeliveryFullName,
            Subtotal = o.Subtotal,
            DeliveryCharge = o.DeliveryCharge,
            TaxPercent = o.TaxPercent,
            TaxAmount = o.TaxAmount,
            DiscountAmount = o.DiscountAmount,
            Total = o.Total,
            Status = o.Status,
            PaymentMethod = o.PaymentMethod,
            PaymentStatus = o.PaymentStatus,
            DeliveryAddress = o.DeliveryAddress,
            PlacedAt = o.PlacedAt,
            Items = o.OrderItems.Select(oi => new OrderItemDto
            {
                MenuItemId = oi.MenuItemId,
                ItemName = oi.ItemName,
                UnitPrice = oi.UnitPrice,
                Quantity = oi.Quantity,
                LineTotal = oi.LineTotal
            }).ToList()
        }));
    }
}
