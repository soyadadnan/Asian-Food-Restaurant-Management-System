namespace AsianFoodRestaurant.Api.Services;

public static class OrderNumberGenerator
{
    public static string Generate() => $"ORD{DateTime.UtcNow:yy}{Random.Shared.Next(10000, 99999)}";
}
