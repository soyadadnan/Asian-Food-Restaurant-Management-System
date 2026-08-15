using AsianFoodRestaurant.Api.Data;
using AsianFoodRestaurant.Api.DTOs;
using AsianFoodRestaurant.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AsianFoodRestaurant.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CouponsController : ControllerBase
{
    private readonly AppDbContext _db;
    public CouponsController(AppDbContext db) => _db = db;

    // GET /api/coupons  (Admin) -> offers & coupons management
    [HttpGet]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<List<CouponDto>>> GetAll()
    {
        var coupons = await _db.Coupons.Select(c => new CouponDto
        {
            Id = c.Id,
            Code = c.Code,
            DiscountType = c.DiscountType,
            DiscountValue = c.DiscountValue,
            MinOrderAmount = c.MinOrderAmount,
            ExpiryDate = c.ExpiryDate,
            IsActive = c.IsActive
        }).ToListAsync();

        return Ok(coupons);
    }

    // POST /api/coupons/validate  -> used by the cart page "Apply" button
    [HttpPost("validate")]
    [Authorize]
    public async Task<ActionResult<CouponDto>> Validate(ApplyCouponDto dto)
    {
        var coupon = await _db.Coupons.FirstOrDefaultAsync(c => c.Code == dto.Code && c.IsActive);
        if (coupon is null || (coupon.ExpiryDate is not null && coupon.ExpiryDate < DateTime.UtcNow))
            return NotFound(new { message = "Invalid or expired coupon code." });

        return Ok(new CouponDto
        {
            Id = coupon.Id,
            Code = coupon.Code,
            DiscountType = coupon.DiscountType,
            DiscountValue = coupon.DiscountValue,
            MinOrderAmount = coupon.MinOrderAmount,
            ExpiryDate = coupon.ExpiryDate,
            IsActive = coupon.IsActive
        });
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<CouponDto>> Create(CouponCreateDto dto)
    {
        if (await _db.Coupons.AnyAsync(c => c.Code == dto.Code))
            return Conflict(new { message = "A coupon with this code already exists." });

        var coupon = new Coupon
        {
            Code = dto.Code,
            DiscountType = dto.DiscountType,
            DiscountValue = dto.DiscountValue,
            MinOrderAmount = dto.MinOrderAmount,
            ExpiryDate = dto.ExpiryDate,
            IsActive = dto.IsActive
        };

        _db.Coupons.Add(coupon);
        await _db.SaveChangesAsync();
        return Ok(coupon);
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Update(int id, CouponCreateDto dto)
    {
        var coupon = await _db.Coupons.FindAsync(id);
        if (coupon is null) return NotFound();

        coupon.Code = dto.Code;
        coupon.DiscountType = dto.DiscountType;
        coupon.DiscountValue = dto.DiscountValue;
        coupon.MinOrderAmount = dto.MinOrderAmount;
        coupon.ExpiryDate = dto.ExpiryDate;
        coupon.IsActive = dto.IsActive;

        await _db.SaveChangesAsync();
        return NoContent();
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(int id)
    {
        var coupon = await _db.Coupons.FindAsync(id);
        if (coupon is null) return NotFound();

        _db.Coupons.Remove(coupon);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}
