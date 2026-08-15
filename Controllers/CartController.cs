using System.Security.Claims;
using AsianFoodRestaurant.Api.Data;
using AsianFoodRestaurant.Api.DTOs;
using AsianFoodRestaurant.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AsianFoodRestaurant.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class CartController : ControllerBase
{
    private readonly AppDbContext _db;
    public CartController(AppDbContext db) => _db = db;

    private const decimal DeliveryCharge = 3.00m;
    private const decimal TaxPercent = 5.00m;

    private int CurrentUserId => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    // GET /api/cart
    [HttpGet]
    public async Task<ActionResult<CartSummaryDto>> GetCart([FromQuery] string? couponCode)
    {
        var cartItems = await _db.CartItems
            .Include(ci => ci.MenuItem)
            .Where(ci => ci.UserId == CurrentUserId)
            .ToListAsync();

        return Ok(await BuildSummary(cartItems, couponCode));
    }

    // POST /api/cart/items
    [HttpPost("items")]
    public async Task<ActionResult<CartSummaryDto>> AddItem(AddToCartDto dto)
    {
        var menuItem = await _db.MenuItems.FindAsync(dto.MenuItemId);
        if (menuItem is null || !menuItem.IsAvailable)
            return BadRequest(new { message = "This menu item is not available." });

        var existing = await _db.CartItems
            .FirstOrDefaultAsync(ci => ci.UserId == CurrentUserId && ci.MenuItemId == dto.MenuItemId);

        if (existing is null)
        {
            _db.CartItems.Add(new CartItem
            {
                UserId = CurrentUserId,
                MenuItemId = dto.MenuItemId,
                Quantity = dto.Quantity
            });
        }
        else
        {
            existing.Quantity += dto.Quantity;
            existing.UpdatedAt = DateTime.UtcNow;
        }

        await _db.SaveChangesAsync();

        var cartItems = await _db.CartItems.Include(ci => ci.MenuItem)
            .Where(ci => ci.UserId == CurrentUserId).ToListAsync();
        return Ok(await BuildSummary(cartItems, null));
    }

    // PUT /api/cart/items/{menuItemId}
    [HttpPut("items/{menuItemId:int}")]
    public async Task<ActionResult<CartSummaryDto>> UpdateItem(int menuItemId, UpdateCartItemDto dto)
    {
        var cartItem = await _db.CartItems
            .FirstOrDefaultAsync(ci => ci.UserId == CurrentUserId && ci.MenuItemId == menuItemId);
        if (cartItem is null) return NotFound();

        cartItem.Quantity = dto.Quantity;
        cartItem.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();

        var cartItems = await _db.CartItems.Include(ci => ci.MenuItem)
            .Where(ci => ci.UserId == CurrentUserId).ToListAsync();
        return Ok(await BuildSummary(cartItems, null));
    }

    // DELETE /api/cart/items/{menuItemId}
    [HttpDelete("items/{menuItemId:int}")]
    public async Task<ActionResult<CartSummaryDto>> RemoveItem(int menuItemId)
    {
        var cartItem = await _db.CartItems
            .FirstOrDefaultAsync(ci => ci.UserId == CurrentUserId && ci.MenuItemId == menuItemId);
        if (cartItem is not null)
        {
            _db.CartItems.Remove(cartItem);
            await _db.SaveChangesAsync();
        }

        var cartItems = await _db.CartItems.Include(ci => ci.MenuItem)
            .Where(ci => ci.UserId == CurrentUserId).ToListAsync();
        return Ok(await BuildSummary(cartItems, null));
    }

    // DELETE /api/cart
    [HttpDelete]
    public async Task<IActionResult> ClearCart()
    {
        var items = _db.CartItems.Where(ci => ci.UserId == CurrentUserId);
        _db.CartItems.RemoveRange(items);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    private async Task<CartSummaryDto> BuildSummary(List<CartItem> cartItems, string? couponCode)
    {
        var itemDtos = cartItems.Select(ci => new CartItemDto
        {
            Id = ci.Id,
            MenuItemId = ci.MenuItemId,
            ItemName = ci.MenuItem!.Name,
            ImageUrl = ci.MenuItem.ImageUrl,
            UnitPrice = ci.MenuItem.Price,
            Quantity = ci.Quantity,
            LineTotal = ci.MenuItem.Price * ci.Quantity
        }).ToList();

        var subtotal = itemDtos.Sum(i => i.LineTotal);
        var delivery = itemDtos.Count > 0 ? DeliveryCharge : 0;

        decimal discount = 0;
        Coupon? coupon = null;
        if (!string.IsNullOrWhiteSpace(couponCode))
        {
            coupon = await _db.Coupons.FirstOrDefaultAsync(c => c.Code == couponCode && c.IsActive);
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
                coupon = null; // invalid / not applicable -> ignore
            }
        }

        var taxable = subtotal - discount;
        var tax = Math.Round(taxable * TaxPercent / 100m, 2);
        var total = taxable + tax + delivery;

        return new CartSummaryDto
        {
            Items = itemDtos,
            Subtotal = subtotal,
            DeliveryCharge = delivery,
            TaxPercent = TaxPercent,
            TaxAmount = tax,
            DiscountAmount = discount,
            CouponCode = coupon?.Code,
            Total = total
        };
    }
}
