using System.ComponentModel.DataAnnotations;
using AsianFoodRestaurant.Api.Models;

namespace AsianFoodRestaurant.Api.DTOs;

public class CouponDto
{
    public int Id { get; set; }
    public string Code { get; set; } = string.Empty;
    public DiscountType DiscountType { get; set; }
    public decimal DiscountValue { get; set; }
    public decimal MinOrderAmount { get; set; }
    public DateTime? ExpiryDate { get; set; }
    public bool IsActive { get; set; }
}

public class CouponCreateDto
{
    [Required, MaxLength(30)]
    public string Code { get; set; } = string.Empty;
    public DiscountType DiscountType { get; set; }
    [Range(0, 100000)]
    public decimal DiscountValue { get; set; }
    public decimal MinOrderAmount { get; set; }
    public DateTime? ExpiryDate { get; set; }
    public bool IsActive { get; set; } = true;
}

public class ReviewCreateDto
{
    [Required]
    public int MenuItemId { get; set; }

    [Range(1, 5)]
    public int Rating { get; set; }

    [MaxLength(500)]
    public string? Comment { get; set; }
}

public class ReviewDto
{
    public int Id { get; set; }
    public int MenuItemId { get; set; }
    public string ReviewerName { get; set; } = string.Empty;
    public int Rating { get; set; }
    public string? Comment { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class AdminDashboardDto
{
    public int TotalOrders { get; set; }
    public decimal TotalSales { get; set; }
    public int TotalCustomers { get; set; }
    public int PendingOrders { get; set; }
    public List<DailySalesPointDto> SalesOverviewThisMonth { get; set; } = new();
    public Dictionary<string, int> OrdersOverviewByStatus { get; set; } = new();
}

public class DailySalesPointDto
{
    public DateOnly Date { get; set; }
    public decimal Sales { get; set; }
}

public class SalesmanDashboardDto
{
    public int TodaysOrders { get; set; }
    public decimal TodaysSales { get; set; }
    public int PendingOrders { get; set; }
    public int CompletedOrders { get; set; }
    public List<OrderDto> RecentOrders { get; set; } = new();
}
