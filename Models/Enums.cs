namespace AsianFoodRestaurant.Api.Models;

public enum UserRole
{
    Customer = 0,
    Admin = 1,
    Salesman = 2
}

public enum OrderStatus
{
    Received = 0,
    Preparing = 1,
    Ready = 2,
    OutForDelivery = 3,
    Delivered = 4,
    Cancelled = 5
}

public enum PaymentMethod
{
    CashOnDelivery = 0,
    CardVisaMaster = 1,
    Bkash = 2,
    Nagad = 3,
    Rocket = 4
}

public enum PaymentStatus
{
    Pending = 0,
    Paid = 1,
    Failed = 2,
    Refunded = 3
}

public enum DiscountType
{
    Percentage = 0,
    Fixed = 1
}

public enum ReservationStatus
{
    Pending = 0,
    Confirmed = 1,
    Cancelled = 2
}
