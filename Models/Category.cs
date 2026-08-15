using System.ComponentModel.DataAnnotations;

namespace AsianFoodRestaurant.Api.Models;

public class Category
{
    public int Id { get; set; }

    [Required, MaxLength(80)]
    public string Name { get; set; } = string.Empty;

    [MaxLength(60)]
    public string? IconName { get; set; }

    public int DisplayOrder { get; set; }

    public ICollection<MenuItem> MenuItems { get; set; } = new List<MenuItem>();
}
