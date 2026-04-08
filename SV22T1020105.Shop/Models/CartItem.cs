namespace SV22T1020105.Shop.Models
{
    /// <summary>
    /// Model cho item trong giỏ hàng
    /// </summary>
    public class CartItem
    {
        public int ProductId { get; set; }
        public string ProductName { get; set; }
        public string Photo { get; set; }
        public decimal Price { get; set; }
        public int Quantity { get; set; }

        /// <summary>
        /// Tính tổng tiền cho item này
        /// </summary>
        public decimal TotalPrice => Price * Quantity;
    }
}