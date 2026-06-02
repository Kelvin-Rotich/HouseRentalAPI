using System;

namespace HouseRentalAPI.Models
{
    public class Booking
    {
        public int Id { get; set; }
        public int TenantId { get; set; }
        public int PropertyId { get; set; }
        public DateTime StartDate { get; set; }
        public string Status { get; set; } = "Pending"; // "Pending", "Approved", "Cancelled"
    }
}