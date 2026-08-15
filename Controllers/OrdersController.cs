using System.Security.Claims;
using AsianFoodRestaurant.Api.Data;
using AsianFoodRestaurant.Api.DTOs;
using AsianFoodRestaurant.Api.Models;
using AsianFoodRestaurant.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AsianFoodRestaurant.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class OrdersController : ControllerBase
{
    private readonly AppDbContext _db;
    private const decimal DeliveryCharge = 3.00m;
    private const decimal TaxPercent = 5.00m;

    public OrdersController(AppDbContext db) => _db = db;

    private int CurrentUserId => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    // POST /api/orders/checkout  -> creates an order from the current user's cart
    [HttpPost("checkout")]
    public async Task<ActionResult<OrderDto>> Checkout(CheckoutDto dto)
    {
        var cartItems = await _db.CartItems.Include(ci => ci.MenuItem)
            .Where(ci => ci.UserId == CurrentUserId).ToListAsync();

        if (cartItems.Count == 0)
            return BadRequest(new { message = "Your cart is empty." });

        var subtotal = cartItems.Sum(ci => ci.MenuItem!.Price * ci.Quantity);

        decimal discount = 0;
        Coupon? coupon = null;
        if (!string.IsNullOrWhiteSpace(dto.CouponCode))
        {
            coupon = await _db.Coupons.FirstOrDefaultAsync(c => c.Code == dto.CouponCode && c.IsActive);
            if (coupon is not null
                && (coupon.ExpiryDate is null || coupon.ExpiryDate >= DateTime.UtcNow)
                && subtotal >= coupon.MinOrderAmount)
            {
                discount = coupon.DiscountType == DiscountType.Percentage
                    ? Math.Round(subtotal * coupon.DiscountValue / 100m, 2)
                    : coupon.DiscountValue;
            }
            else
            {
                coupon = null;
            }
        }

        var taxable = subtotal - discount;
        var tax = Math.Round(taxable * TaxPercent / 100m, 2);
        var total = taxable + tax + DeliveryCharge;

        var order = new Order
        {
            OrderNumber = OrderNumberGenerator.Generate(),
            UserId = CurrentUserId,
            Subtotal = subtotal,
            DeliveryCharge = DeliveryCharge,
            TaxPercent = TaxPercent,
            TaxAmount = tax,
            DiscountAmount = discount,
            CouponCode = coupon?.Code,
            Total = total,
            Status = OrderStatus.Received,
            PaymentMethod = dto.PaymentMethod,
            PaymentStatus = dto.PaymentMethod == PaymentMethod.CashOnDelivery ? PaymentStatus.Pending : PaymentStatus.Paid,
            DeliveryFullName = dto.FullName,
            DeliveryPhone = dto.Phone,
            DeliveryEmail = dto.Email,
            DeliveryAddress = dto.Address,
            City = dto.City,
            ZipCode = dto.ZipCode,
            SpecialInstructions = dto.SpecialInstructions,
            OrderItems = cartItems.Select(ci => new OrderItem
            {
                MenuItemId = ci.MenuItemId,
                ItemName = ci.MenuItem!.Name,
                UnitPrice = ci.MenuItem.Price,
                Quantity = ci.Quantity,
                LineTotal = ci.MenuItem.Price * ci.Quantity
            }).ToList()
        };

        _db.Orders.Add(order);
        _db.CartItems.RemoveRange(cartItems);
        await _db.SaveChangesAsync();

        return Ok(ToDto(order));
    }

    // GET /api/orders/mine
    [HttpGet("mine")]
    public async Task<ActionResult<List<OrderDto>>> GetMyOrders()
    {
        var orders = await _db.Orders.Include(o => o.OrderItems).Include(o => o.User)
            .Where(o => o.UserId == CurrentUserId)
            .OrderByDescending(o => o.PlacedAt)
            .ToListAsync();

        return Ok(orders.Select(ToDto).ToList());
    }

    // GET /api/orders/track/{orderNumber}  -> order tracking page
    [HttpGet("track/{orderNumber}")]
    public async Task<ActionResult<OrderDto>> Track(string orderNumber)
    {
        var order = await _db.Orders.Include(o => o.OrderItems).Include(o => o.User)
            .FirstOrDefaultAsync(o => o.OrderNumber == orderNumber);

        if (order is null) return NotFound();

        // Customers may only track their own orders; staff may track any.
        var role = User.FindFirstValue(ClaimTypes.Role);
        if (role == nameof(UserRole.Customer) && order.UserId != CurrentUserId)
            return Forbid();

        return Ok(ToDto(order));
    }

    // GET /api/orders  (Admin/Salesman) -> order management list
    [HttpGet]
    [Authorize(Roles = "Admin,Salesman")]
    public async Task<ActionResult<List<OrderDto>>> GetAll([FromQuery] OrderStatus? status, [FromQuery] string? search)
    {
        var query = _db.Orders.Include(o => o.OrderItems).Include(o => o.User).AsQueryable();

        if (status.HasValue)
            query = query.Where(o => o.Status == status);

        if (!string.IsNullOrWhiteSpace(search))
            query = query.Where(o => o.OrderNumber.Contains(search) || o.DeliveryFullName.Contains(search));

        var orders = await query.OrderByDescending(o => o.PlacedAt).ToListAsync();
        return Ok(orders.Select(ToDto).ToList());
    }

    // PUT /api/orders/{id}/status  (Admin/Salesman)
    [HttpPut("{id:int}/status")]
    [Authorize(Roles = "Admin,Salesman")]
    public async Task<ActionResult<OrderDto>> UpdateStatus(int id, OrderStatusUpdateDto dto)
    {
        var order = await _db.Orders.Include(o => o.OrderItems).Include(o => o.User)
            .FirstOrDefaultAsync(o => o.Id == id);
        if (order is null) return NotFound();

        order.Status = dto.Status;
        order.UpdatedAt = DateTime.UtcNow;

        switch (dto.Status)
        {
            case OrderStatus.Preparing: order.PreparingAt = DateTime.UtcNow; break;
            case OrderStatus.Ready: order.ReadyAt = DateTime.UtcNow; break;
            case OrderStatus.OutForDelivery: order.OutForDeliveryAt = DateTime.UtcNow; break;
            case OrderStatus.Delivered:
                order.DeliveredAt = DateTime.UtcNow;
                if (order.PaymentMethod == PaymentMethod.CashOnDelivery)
                    order.PaymentStatus = PaymentStatus.Paid;
                break;
        }

        await _db.SaveChangesAsync();
        return Ok(ToDto(order));
    }

    // PUT /api/orders/{id}/assign  (Admin) -> assign a salesman to handle the order
    [HttpPut("{id:int}/assign")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> AssignSalesman(int id, OrderAssignSalesmanDto dto)
    {
        var order = await _db.Orders.FindAsync(id);
        if (order is null) return NotFound();

        var salesman = await _db.Users.FirstOrDefaultAsync(u => u.Id == dto.SalesmanId && u.Role == UserRole.Salesman);
        if (salesman is null) return BadRequest(new { message = "Invalid salesman." });

        order.SalesmanId = dto.SalesmanId;
        order.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return NoContent();
    }

    private static OrderDto ToDto(Order o) => new()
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
    };
}
