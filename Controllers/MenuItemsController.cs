using AsianFoodRestaurant.Api.Data;
using AsianFoodRestaurant.Api.DTOs;
using AsianFoodRestaurant.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AsianFoodRestaurant.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class MenuItemsController : ControllerBase
{
    private readonly AppDbContext _db;
    public MenuItemsController(AppDbContext db) => _db = db;

    // GET /api/menuitems?categoryId=&search=&sort=price_asc|price_desc|rating|default
    [HttpGet]
    public async Task<ActionResult<List<MenuItemDto>>> GetAll(
        [FromQuery] int? categoryId, [FromQuery] string? search, [FromQuery] string? sort)
    {
        var query = _db.MenuItems.Include(m => m.Category).Where(m => m.IsAvailable).AsQueryable();

        if (categoryId.HasValue)
            query = query.Where(m => m.CategoryId == categoryId.Value);

        if (!string.IsNullOrWhiteSpace(search))
            query = query.Where(m => m.Name.Contains(search));

        query = sort switch
        {
            "price_asc" => query.OrderBy(m => m.Price),
            "price_desc" => query.OrderByDescending(m => m.Price),
            "rating" => query.OrderByDescending(m => m.Rating),
            _ => query.OrderBy(m => m.Id)
        };

        var items = await query.Select(m => new MenuItemDto
        {
            Id = m.Id,
            Name = m.Name,
            Description = m.Description,
            Price = m.Price,
            ImageUrl = m.ImageUrl,
            CategoryId = m.CategoryId,
            CategoryName = m.Category!.Name,
            Rating = m.Rating,
            RatingCount = m.RatingCount,
            IsAvailable = m.IsAvailable
        }).ToListAsync();

        return Ok(items);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<MenuItemDto>> GetById(int id)
    {
        var m = await _db.MenuItems.Include(x => x.Category).FirstOrDefaultAsync(x => x.Id == id);
        if (m is null) return NotFound();

        return Ok(new MenuItemDto
        {
            Id = m.Id,
            Name = m.Name,
            Description = m.Description,
            Price = m.Price,
            ImageUrl = m.ImageUrl,
            CategoryId = m.CategoryId,
            CategoryName = m.Category!.Name,
            Rating = m.Rating,
            RatingCount = m.RatingCount,
            IsAvailable = m.IsAvailable
        });
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<MenuItemDto>> Create(MenuItemCreateDto dto)
    {
        if (!await _db.Categories.AnyAsync(c => c.Id == dto.CategoryId))
            return BadRequest(new { message = "Invalid categoryId." });

        var item = new MenuItem
        {
            Name = dto.Name,
            Description = dto.Description,
            Price = dto.Price,
            ImageUrl = dto.ImageUrl,
            CategoryId = dto.CategoryId,
            IsAvailable = dto.IsAvailable
        };
        _db.MenuItems.Add(item);
        await _db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetById), new { id = item.Id }, item.Id);
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Update(int id, MenuItemUpdateDto dto)
    {
        var item = await _db.MenuItems.FindAsync(id);
        if (item is null) return NotFound();

        item.Name = dto.Name;
        item.Description = dto.Description;
        item.Price = dto.Price;
        item.ImageUrl = dto.ImageUrl;
        item.CategoryId = dto.CategoryId;
        item.IsAvailable = dto.IsAvailable;

        await _db.SaveChangesAsync();
        return NoContent();
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(int id)
    {
        var item = await _db.MenuItems.FindAsync(id);
        if (item is null) return NotFound();

        _db.MenuItems.Remove(item);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}
