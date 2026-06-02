using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using HouseRentalAPI.Data;
using HouseRentalAPI.Models;
using System.Security.Claims;

namespace HouseRentalAPI.Controllers;

[Route("api/[controller]")]
[ApiController]
public class PropertiesController : ControllerBase
{
    private readonly RentalDbContext _context;

    public PropertiesController(RentalDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<Property>>> GetProperties([FromQuery] string? address, [FromQuery] decimal? maxPrice)
    {
        var query = _context.Properties.AsQueryable();

        if (!string.IsNullOrEmpty(address))
            query = query.Where(p => p.Address.Contains(address));

        if (maxPrice.HasValue)
            query = query.Where(p => p.PricePerMonth <= maxPrice.Value);

        return await query.ToListAsync();
    }

    [HttpPost]
    [Authorize(Roles = "Landlord,Caretaker")]
    public async Task<ActionResult<Property>> PostProperty(Property property)
    {
        var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value!);
        property.LandlordId = userId;

        _context.Properties.Add(property);
        await _context.SaveChangesAsync();

        return CreatedAtAction(nameof(GetProperties), new { id = property.Id }, property);
    }

[HttpPut("{id}/toggle-status")]
[Authorize(Roles = "Landlord,Caretaker")]
public async Task<IActionResult> TogglePropertyStatus(int id)
{
    // Find the property in the database
    var property = await _context.Properties.FindAsync(id);
    if (property == null)
        return NotFound("Property not found.");

    // Simple security check: Ensure the logged-in landlord owns this property
    var userId = int.Parse(User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value!);
    if (property.LandlordId != userId)
        return Forbid("You do not have permission to manage this listing.");

    // Flip the status (if it was true, it becomes false, and vice versa)
    property.IsAvailable = !property.IsAvailable;

    await _context.SaveChangesAsync();
    return Ok(new { message = "Property status updated successfully.", isAvailable = property.IsAvailable });
}

}