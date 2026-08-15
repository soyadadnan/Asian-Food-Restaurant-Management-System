using System.ComponentModel.DataAnnotations;

namespace AsianFoodRestaurant.Api.DTOs;

public class CartItemDto
{
    public int Id { get; set; }
    public int MenuItemId { get; set; }
    public string ItemName { get; set; } = string.Empty;
    public string? ImageUrl { get; set; }
    public decimal UnitPrice { get; set; }
    public int Quantity { get; set; }
    public decimal LineTotal { get; set; }
}

public class CartSummaryDto
{
    public List<CartItemDto> Items { get; set; } = new();
    public decimal Subtotal { get; set; }
    public decimal DeliveryCharge { get; set; }
    public decimal TaxPercent { get; set; }
    public decimal TaxAmount { get; set; }
    public decimal DiscountAmount { get; set; }
    public string? CouponCode { get; set; }
    public decimal Total { get; set; }
}

public class AddToCartDto
{
    [Required]
    public int MenuItemId { get; set; }

    [Range(1, 999)]
    public int Quantity { get; set; } = 1;
}

public class UpdateCartItemDto
{
    [Range(1, 999)]
    public int Quantity { get; set; }
}

public class ApplyCouponDto
{
    [Required]
    public string Code { get; set; } = string.Empty;
}
