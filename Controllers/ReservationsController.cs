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
[Authorize]
public class ReservationsController : ControllerBase
{
    private readonly AppDbContext _db;
    public ReservationsController(AppDbContext db) => _db = db;

    private int CurrentUserId => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    // POST /api/reservations  -> table reservation page
    [HttpPost]
    public async Task<ActionResult<ReservationDto>> Create(ReservationCreateDto dto)
    {
        var reservation = new Reservation
        {
            UserId = CurrentUserId,
            FullName = dto.FullName,
            Phone = dto.Phone,
            Date = dto.Date,
            Time = dto.Time,
            NumberOfGuests = dto.NumberOfGuests,
            SpecialRequest = dto.SpecialRequest,
            Status = ReservationStatus.Pending
        };

        _db.Reservations.Add(reservation);
        await _db.SaveChangesAsync();

        return Ok(ToDto(reservation));
    }

    // GET /api/reservations/mine
    [HttpGet("mine")]
    public async Task<ActionResult<List<ReservationDto>>> GetMine()
    {
        var reservations = await _db.Reservations
            .Where(r => r.UserId == CurrentUserId)
            .OrderByDescending(r => r.CreatedAt)
            .ToListAsync();

        return Ok(reservations.Select(ToDto).ToList());
    }

    // GET /api/reservations  (Admin)
    [HttpGet]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<List<ReservationDto>>> GetAll()
    {
        var reservations = await _db.Reservations.OrderByDescending(r => r.CreatedAt).ToListAsync();
        return Ok(reservations.Select(ToDto).ToList());
    }

    // PUT /api/reservations/{id}/status  (Admin)
    [HttpPut("{id:int}/status")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> UpdateStatus(int id, ReservationStatusUpdateDto dto)
    {
        var reservation = await _db.Reservations.FindAsync(id);
        if (reservation is null) return NotFound();

        reservation.Status = dto.Status;
        await _db.SaveChangesAsync();
        return NoContent();
    }

    private static ReservationDto ToDto(Reservation r) => new()
    {
        Id = r.Id,
        FullName = r.FullName,
        Phone = r.Phone,
        Date = r.Date,
        Time = r.Time,
        NumberOfGuests = r.NumberOfGuests,
        SpecialRequest = r.SpecialRequest,
        Status = r.Status
    };
}
