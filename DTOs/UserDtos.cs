namespace HouseRentalAPI.DTOs;

public record UserRegisterDto(string Name, string Email, string Password, string Role);
public record UserLoginDto(string Email, string Password);