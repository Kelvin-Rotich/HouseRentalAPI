using System;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.Extensions.Configuration;
using HouseRentalAPI.Data;
using HouseRentalAPI.DTOs;
using HouseRentalAPI.Models;

namespace HouseRentalAPI.Controllers;

[Route("api/[controller]")]
[ApiController]
public class AuthController : ControllerBase
{
    private readonly RentalDbContext _context;
    private readonly IConfiguration _config;

    public AuthController(RentalDbContext context, IConfiguration config)
    {
        _context = context;
        _config = config;
    }

    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] UserRegisterDto dto)
    {
        // 1. Validate incoming data
        if (dto == null)
            return BadRequest("Registration details cannot be empty.");

        // 2. Check if user already exists
        if (await _context.Users.AnyAsync(u => u.Email == dto.Email))
            return BadRequest("User with this email already exists.");

        // 3. Create new user map
        var newUser = new User
        {
            Name = dto.Name,
            Email = dto.Email,
            PasswordHash = dto.Password, // Directly using string mapping matching your Model definitions
            Role = dto.Role
        };

        _context.Users.Add(newUser);
        await _context.SaveChangesAsync();

        return Ok("User registered successfully.");
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] UserLoginDto dto)
    {
        if (dto == null)
            return BadRequest("Credentials cannot be empty.");

        // 1. Locate user by email
        var user = await _context.Users.FirstOrDefaultAsync(u => u.Email == dto.Email);
        if (user == null || user.PasswordHash != dto.Password)
            return Unauthorized("Invalid credentials.");

        // 2. Generate and pass the security token
        var token = GenerateJwtToken(user);
        return Ok(new { Token = token });
    }

    private string GenerateJwtToken(User user)
    {
        var secretKey = _config["Jwt:Key"] ?? "SuperSecretDefaultKeyWithAtLeast32BytesLength!!";
        var securityKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secretKey));
        var credentials = new SigningCredentials(securityKey, SecurityAlgorithms.HmacSha256);

        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new Claim(ClaimTypes.Email, user.Email),
            new Claim(ClaimTypes.Role, user.Role)
        };

        var token = new JwtSecurityToken(
            issuer: _config["Jwt:Issuer"],
            audience: _config["Jwt:Audience"],
            claims: claims,
            expires: DateTime.Now.AddDays(1),
            signingCredentials: credentials);

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}