using System.ComponentModel.DataAnnotations;
using AsianFoodRestaurant.Api.Models;

namespace AsianFoodRestaurant.Api.DTOs;

public class ReservationCreateDto
{
    [Required, MaxLength(120)]
    public string FullName { get; set; } = string.Empty;

    [Required, MaxLength(30)]
    public string Phone { get; set; } = string.Empty;

    [Required]
    public DateOnly Date { get; set; }

    [Required]
    public TimeOnly Time { get; set; }

    [Range(1, 50)]
    public int NumberOfGuests { get; set; } = 1;

    public string? SpecialRequest { get; set; }
}

public class ReservationDto
{
    public int Id { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public DateOnly Date { get; set; }
    public TimeOnly Time { get; set; }
    public int NumberOfGuests { get; set; }
    public string? SpecialRequest { get; set; }
    public ReservationStatus Status { get; set; }
}

public class ReservationStatusUpdateDto
{
    [Required]
    public ReservationStatus Status { get; set; }
}
