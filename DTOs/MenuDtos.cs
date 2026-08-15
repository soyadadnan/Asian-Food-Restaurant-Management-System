using System.ComponentModel.DataAnnotations;

namespace AsianFoodRestaurant.Api.DTOs;

public class CategoryDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? IconName { get; set; }
    public int DisplayOrder { get; set; }
}

public class CategoryCreateDto
{
    [Required, MaxLength(80)]
    public string Name { get; set; } = string.Empty;
    public string? IconName { get; set; }
    public int DisplayOrder { get; set; }
}

public class MenuItemDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public decimal Price { get; set; }
    public string? ImageUrl { get; set; }
    public int CategoryId { get; set; }
    public string? CategoryName { get; set; }
    public decimal Rating { get; set; }
    public int RatingCount { get; set; }
    public bool IsAvailable { get; set; }
}

public class MenuItemCreateDto
{
    [Required, MaxLength(150)]
    public string Name { get; set; } = string.Empty;

    [MaxLength(500)]
    public string? Description { get; set; }

    [Range(0, 100000)]
    public decimal Price { get; set; }

    public string? ImageUrl { get; set; }

    [Required]
    public int CategoryId { get; set; }

    public bool IsAvailable { get; set; } = true;
}

public class MenuItemUpdateDto : MenuItemCreateDto { }
