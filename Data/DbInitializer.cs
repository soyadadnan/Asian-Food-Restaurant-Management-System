using System.Text.Json;
using AsianFoodRestaurant.Api.Models;

namespace AsianFoodRestaurant.Api.Data;

/// <summary>
/// Reads the JSON seed files under Data/SeedData and writes them into the
/// SQL Server database via EF Core (Code-First). Runs once on startup;
/// it is idempotent (skips if data already exists).
/// </summary>
public static class DbInitializer
{
    private record CategorySeed(string Name, string? IconName, int DisplayOrder);

    private record MenuItemSeed(
        string Name, string? Description, decimal Price,
        string CategoryName, string? ImageUrl, decimal Rating, int RatingCount);

    public static async Task SeedAsync(AppDbContext db, IWebHostEnvironment env)
    {
        await db.Database.EnsureCreatedAsync();

        if (!db.Categories.Any())
        {
            var path = Path.Combine(env.ContentRootPath, "Data", "SeedData", "categories.json");
            if (File.Exists(path))
            {
                var json = await File.ReadAllTextAsync(path);
                var seeds = JsonSerializer.Deserialize<List<CategorySeed>>(json,
                    new JsonSerializerOptions { PropertyNameCaseInsensitive = true }) ?? new();

                foreach (var s in seeds)
                {
                    db.Categories.Add(new Category
                    {
                        Name = s.Name,
                        IconName = s.IconName,
                        DisplayOrder = s.DisplayOrder
                    });
                }
                await db.SaveChangesAsync();
            }
        }

        if (!db.MenuItems.Any())
        {
            var path = Path.Combine(env.ContentRootPath, "Data", "SeedData", "menuitems.json");
            if (File.Exists(path))
            {
                var json = await File.ReadAllTextAsync(path);
                var seeds = JsonSerializer.Deserialize<List<MenuItemSeed>>(json,
                    new JsonSerializerOptions { PropertyNameCaseInsensitive = true }) ?? new();

                var categories = db.Categories.ToDictionary(c => c.Name, c => c.Id);

                foreach (var s in seeds)
                {
                    if (!categories.TryGetValue(s.CategoryName, out var categoryId))
                        continue;

                    db.MenuItems.Add(new MenuItem
                    {
                        Name = s.Name,
                        Description = s.Description,
                        Price = s.Price,
                        CategoryId = categoryId,
                        ImageUrl = s.ImageUrl,
                        Rating = s.Rating,
                        RatingCount = s.RatingCount,
                        IsAvailable = true
                    });
                }
                await db.SaveChangesAsync();
            }
        }

        if (!db.Users.Any(u => u.Role == UserRole.Admin))
        {
            db.Users.Add(new User
            {
                FullName = "System Admin",
                Email = "admin@asianfood.local",
                PasswordHash = BCrypt.Net.BCrypt.HashPassword("Admin@123"),
                Role = UserRole.Admin,
                Phone = "+880 1700-000000"
            });
            await db.SaveChangesAsync();
        }
    }
}
