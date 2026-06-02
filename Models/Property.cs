namespace HouseRentalAPI.Models
{
    public class Property
    {
        public int Id { get; set; }
        public required string Title { get; set; }
        public string? Description { get; set; }
        public required string Address { get; set; }
        public decimal PricePerMonth { get; set; }
        public bool IsAvailable { get; set; } = true;
        public int LandlordId { get; set; }
    }
}