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
public class ReviewsController : ControllerBase
{
    private readonly AppDbContext _db;
    public ReviewsController(AppDbContext db) => _db = db;

    private int CurrentUserId => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    // GET /api/reviews/menuitem/{menuItemId}
    [HttpGet("menuitem/{menuItemId:int}")]
    public async Task<ActionResult<List<ReviewDto>>> GetForMenuItem(int menuItemId)
    {
        var reviews = await _db.Reviews.Include(r => r.User)
            .Where(r => r.MenuItemId == menuItemId)
            .OrderByDescending(r => r.CreatedAt)
            .Select(r => new ReviewDto
            {
                Id = r.Id,
                MenuItemId = r.MenuItemId,
                ReviewerName = r.User!.FullName,
                Rating = r.Rating,
                Comment = r.Comment,
                CreatedAt = r.CreatedAt
            }).ToListAsync();

        return Ok(reviews);
    }

    // POST /api/reviews
    [HttpPost]
    [Authorize(Roles = "Customer")]
    public async Task<ActionResult<ReviewDto>> Create(ReviewCreateDto dto)
    {
        var menuItem = await _db.MenuItems.FindAsync(dto.MenuItemId);
        if (menuItem is null) return NotFound(new { message = "Menu item not found." });

        var review = new Review
        {
            MenuItemId = dto.MenuItemId,
            UserId = CurrentUserId,
            Rating = dto.Rating,
            Comment = dto.Comment
        };
        _db.Reviews.Add(review);

        // Recalculate aggregate rating
        var allRatings = await _db.Reviews.Where(r => r.MenuItemId == dto.MenuItemId)
            .Select(r => r.Rating).ToListAsync();
        allRatings.Add(dto.Rating);
        menuItem.Rating = Math.Round((decimal)allRatings.Average(), 2);
        menuItem.RatingCount = allRatings.Count;

        await _db.SaveChangesAsync();

        return Ok(new ReviewDto
        {
            Id = review.Id,
            MenuItemId = review.MenuItemId,
            Rating = review.Rating,
            Comment = review.Comment,
            CreatedAt = review.CreatedAt
        });
    }
}
