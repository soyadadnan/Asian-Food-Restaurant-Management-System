using System.ComponentModel.DataAnnotations;

namespace AsianFoodRestaurant.Api.Models;

public class Reservation
{
    public int Id { get; set; }

    public int UserId { get; set; }
    public User? User { get; set; }

    [Required, MaxLength(120)]
    public string FullName { get; set; } = string.Empty;

    [Required, MaxLength(30)]
    public string Phone { get; set; } = string.Empty;

    public DateOnly Date { get; set; }
    public TimeOnly Time { get; set; }

    public int NumberOfGuests { get; set; } = 1;

    [MaxLength(300)]
    public string? SpecialRequest { get; set; }

    public ReservationStatus Status { get; set; } = ReservationStatus.Pending;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
