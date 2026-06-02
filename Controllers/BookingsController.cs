using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using HouseRentalAPI.Data;
using HouseRentalAPI.DTOs;
using HouseRentalAPI.Models;
using System.Security.Claims;

namespace HouseRentalAPI.Controllers;

[Route("api/[controller]")]
[ApiController]
[Authorize]
public class BookingsController : ControllerBase
{
    private readonly RentalDbContext _context;

    public BookingsController(RentalDbContext context)
    {
        _context = context;
    }

    [HttpPost]
    [Authorize(Roles = "Tenant")]
    public async Task<IActionResult> CreateBooking(CreateBookingDto dto)
    {
        var tenantId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value!);

        var property = await _context.Properties.FindAsync(dto.PropertyId);
        if (property == null || !property.IsAvailable) 
            return BadRequest("Property is unavailable or does not exist.");

        var booking = new Booking
        {
            TenantId = tenantId,
            PropertyId = dto.PropertyId,
            StartDate = dto.StartDate,
            Status = "Pending"
        };

        _context.Bookings.Add(booking);
        await _context.SaveChangesAsync();
        return Ok(booking);
    }
}