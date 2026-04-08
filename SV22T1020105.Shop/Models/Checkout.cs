namespace SV22T1020105.Shop.Models
{
    /// <summary>
    /// Model cho trang checkout
    /// </summary>
    public class CheckoutModel
    {
        public int CustomerId { get; set; }
        public string FullName { get; set; }
        public string Email { get; set; }
        public string Phone { get; set; }
        public string DeliveryAddress { get; set; }
        public string Province { get; set; }
        public string District { get; set; }
        public string Ward { get; set; }
        public string ShippingMethod { get; set; } = "standard";
        public string PaymentMethod { get; set; } = "cod";
        public string Notes { get; set; }
        public List<CartItem> CartItems { get; set; } = new();
    }
}