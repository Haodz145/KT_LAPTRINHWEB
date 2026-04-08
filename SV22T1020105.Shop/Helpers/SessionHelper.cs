using Microsoft.AspNetCore.Http;
using System.Text.Json;

namespace SV22T1020105.Shop.Helpers
{
    /// <summary>
    /// Helper để làm việc với Session
    /// </summary>
    public static class SessionHelper
    {
        /// <summary>
        /// Lưu object vào session
        /// </summary>
        public static void SetObjectAsJson(this ISession session, string key, object value)
        {
            session.SetString(key, JsonSerializer.Serialize(value));
        }

        /// <summary>
        /// Lấy object từ session
        /// </summary>
        public static T GetObjectFromJson<T>(this ISession session, string key)
        {
            var value = session.GetString(key);
            return value == null ? default : JsonSerializer.Deserialize<T>(value);
        }

        /// <summary>
        /// Kiểm tra đã đăng nhập chưa
        /// </summary>
        public static bool IsLoggedIn(this ISession session)
        {
            return !string.IsNullOrEmpty(session.GetString("CustomerId"));
        }

        /// <summary>
        /// Lấy ID khách hàng từ session
        /// </summary>
        public static int GetCustomerId(this ISession session)
        {
            var id = session.GetString("CustomerId");
            return string.IsNullOrEmpty(id) ? 0 : int.Parse(id);
        }
    }
}