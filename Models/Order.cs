using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace AsianFoodRestaurant.Api.Models;

public class Order
{
    public int Id { get; set; }

    [Required, MaxLength(20)]
    public string OrderNumber { get; set; } = string.Empty; // e.g. ORD12345

    public int UserId { get; set; }
    public User? User { get; set; }

    // Assigned salesman/staff handling this order (nullable = unassigned)
    public int? SalesmanId { get; set; }
    public User? Salesman { get; set; }

    [Column(TypeName = "decimal(10,2)")]
    public decimal Subtotal { get; set; }

    [Column(TypeName = "decimal(10,2)")]
    public decimal DeliveryCharge { get; set; } = 3.00m;

    [Column(TypeName = "decimal(10,2)")]
    public decimal TaxAmount { get; set; }

    [Column(TypeName = "decimal(5,2)")]
    public decimal TaxPercent { get; set; } = 5.00m;

    [Column(TypeName = "decimal(10,2)")]
    public decimal DiscountAmount { get; set; } = 0;

    public string? CouponCode { get; set; }

    [Column(TypeName = "decimal(10,2)")]
    public decimal Total { get; set; }

    public OrderStatus Status { get; set; } = OrderStatus.Received;
    public PaymentMethod PaymentMethod { get; set; } = PaymentMethod.CashOnDelivery;
    public PaymentStatus PaymentStatus { get; set; } = PaymentStatus.Pending;

    // Delivery info snapshot (as entered at checkout)
    [Required, MaxLength(120)]
    public string DeliveryFullName { get; set; } = string.Empty;

    [Required, MaxLength(30)]
    public string DeliveryPhone { get; set; } = string.Empty;

    [MaxLength(150)]
    public string? DeliveryEmail { get; set; }

    [Required, MaxLength(250)]
    public string DeliveryAddress { get; set; } = string.Empty;

    [MaxLength(120)]
    public string? City { get; set; }

    [MaxLength(20)]
    public string? ZipCode { get; set; }

    [MaxLength(300)]
    public string? SpecialInstructions { get; set; }

    public DateTime PlacedAt { get; set; } = DateTime.UtcNow;
    public DateTime? PreparingAt { get; set; }
    public DateTime? ReadyAt { get; set; }
    public DateTime? OutForDeliveryAt { get; set; }
    public DateTime? DeliveredAt { get; set; }
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<OrderItem> OrderItems { get; set; } = new List<OrderItem>();
}
