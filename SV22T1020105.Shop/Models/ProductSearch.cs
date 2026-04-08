using SV22T1020105.Models.Catalog;

namespace SV22T1020105.Shop.Models
{
    /// <summary>
    /// Model cho tìm kiếm sản phẩm
    /// </summary>
    public class ProductSearchModel
    {
        public int? CategoryId { get; set; }
        public string Keyword { get; set; }
        public decimal? MinPrice { get; set; }
        public decimal? MaxPrice { get; set; }
        public string SortBy { get; set; } = "newest";  // newest, priceLow, priceHigh, popular
        public int Page { get; set; } = 1;
        public int PageSize { get; set; } = 12;
    }

    /// <summary>
    /// Model kết quả tìm kiếm
    /// </summary>
    public class ProductSearchResult
    {
        public List<Product> Products { get; set; } = new();
        public int TotalCount { get; set; }
        public int CurrentPage { get; set; }
        public int TotalPages { get; set; }
        public int PageSize { get; set; }
    }
}