using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace SV22T1020105.Models.Orders
{
        public class Order
        {
            public int OrderID { get; set; }
            public int CustomerID { get; set; }
            public DateTime OrderTime { get; set; }
            public string DeliveryProvince { get; set; } = string.Empty;
            public string DeliveryAddress { get; set; } = string.Empty;
            public int? EmployeeID { get; set; }
            public DateTime? AcceptTime { get; set; }
            public int? ShipperID { get; set; }
            public DateTime? ShippedTime { get; set; }
            public DateTime? FinishedTime { get; set; }
            public int Status { get; set; }
        }
}