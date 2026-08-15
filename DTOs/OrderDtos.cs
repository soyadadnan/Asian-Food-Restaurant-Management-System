using System.ComponentModel.DataAnnotations;
using AsianFoodRestaurant.Api.Models;

namespace AsianFoodRestaurant.Api.DTOs;

public class CheckoutDto
{
    [Required, MaxLength(120)]
    public string FullName { get; set; } = string.Empty;

    [Required, MaxLength(30)]
    public string Phone { get; set; } = string.Empty;

    [EmailAddress]
    public string? Email { get; set; }

    [Required, MaxLength(250)]
    public string Address { get; set; } = string.Empty;

    public string? City { get; set; }
    public string? ZipCode { get; set; }
    public string? SpecialInstructions { get; set; }

    [Required]
    public PaymentMethod PaymentMethod { get; set; }

    public string? CouponCode { get; set; }
}

public class OrderItemDto
{
    public int MenuItemId { get; set; }
    public string ItemName { get; set; } = string.Empty;
    public decimal UnitPrice { get; set; }
    public int Quantity { get; set; }
    public decimal LineTotal { get; set; }
}

public class OrderDto
{
    public int Id { get; set; }
    public string OrderNumber { get; set; } = string.Empty;
    public string CustomerName { get; set; } = string.Empty;
    public decimal Subtotal { get; set; }
    public decimal DeliveryCharge { get; set; }
    public decimal TaxPercent { get; set; }
    public decimal TaxAmount { get; set; }
    public decimal DiscountAmount { get; set; }
    public decimal Total { get; set; }
    public OrderStatus Status { get; set; }
    public PaymentMethod PaymentMethod { get; set; }
    public PaymentStatus PaymentStatus { get; set; }
    public string DeliveryAddress { get; set; } = string.Empty;
    public DateTime PlacedAt { get; set; }
    public List<OrderItemDto> Items { get; set; } = new();
}

public class OrderStatusUpdateDto
{
    [Required]
    public OrderStatus Status { get; set; }
}

public class OrderAssignSalesmanDto
{
    [Required]
    public int SalesmanId { get; set; }
}
