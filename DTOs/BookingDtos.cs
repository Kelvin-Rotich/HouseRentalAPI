using System;

namespace HouseRentalAPI.DTOs;

public record CreateBookingDto(int PropertyId, DateTime StartDate);
public record UpdateBookingStatusDto(string Status);