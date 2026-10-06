using System;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using MongoDB.Bson;
using MongoDB.Driver;
using MongoDB.EntityFrameworkCore.Extensions;
using CricketAuction.Application.Interfaces.Repositories;
using CricketAuction.Persistence.Context;
using CricketAuction.Persistence.Repositories;

namespace CricketAuction.Persistence
{
    public static class DependencyInjection
    {
        public static IServiceCollection AddPersistenceServices(this IServiceCollection services, IConfiguration configuration)
        {
            var rawConnectionString = configuration.GetConnectionString("MongoDbConnection") 
                ?? configuration.GetConnectionString("DefaultConnection") 
                ?? "mongodb://localhost:27017";
            var databaseName = configuration["DatabaseName"] ?? "CricketEcosystemDb";

            var connectionString = NormalizeMongoConnectionString(rawConnectionString);

            try
            {
                var mongoClient = new MongoClient(connectionString);

                // Test connection / ping
                var db = mongoClient.GetDatabase(databaseName);
                db.RunCommand<BsonDocument>(new BsonDocument("ping", 1));
                Console.WriteLine($"🍃 [CricketAuction] Successfully connected to MongoDB Database: '{databaseName}'");

                services.AddSingleton<IMongoClient>(mongoClient);
                services.AddDbContext<CricketAuctionDbContext>(options =>
                {
                    options.UseMongoDB(mongoClient, databaseName);
                });
            }
            catch (Exception ex)
            {
                Console.WriteLine($"❌ [CricketAuction] Failed to connect to MongoDB Database '{databaseName}'. Error: {ex.Message}");
                throw;
            }

            services.AddScoped(typeof(IGenericRepository<>), typeof(GenericRepository<>));
            services.AddScoped<IUnitOfWork, UnitOfWork>();

            return services;
        }

        public static string NormalizeMongoConnectionString(string connectionString)
        {
            if (string.IsNullOrWhiteSpace(connectionString)) return connectionString;
            try
            {
                string scheme = "";
                if (connectionString.StartsWith("mongodb+srv://", StringComparison.OrdinalIgnoreCase))
                    scheme = "mongodb+srv://";
                else if (connectionString.StartsWith("mongodb://", StringComparison.OrdinalIgnoreCase))
                    scheme = "mongodb://";
                else
                    return connectionString;

                var withoutScheme = connectionString.Substring(scheme.Length);
                var queryOrPathIdx = withoutScheme.IndexOfAny(new[] { '/', '?' });
                var authority = queryOrPathIdx >= 0 ? withoutScheme.Substring(0, queryOrPathIdx) : withoutScheme;
                var rest = queryOrPathIdx >= 0 ? withoutScheme.Substring(queryOrPathIdx) : "";

                var atIdx = authority.LastIndexOf('@');
                if (atIdx < 0) return connectionString;

                var userInfo = authority.Substring(0, atIdx);
                var hosts = authority.Substring(atIdx + 1);

                var colonIdx = userInfo.IndexOf(':');
                if (colonIdx >= 0)
                {
                    var user = userInfo.Substring(0, colonIdx);
                    var pass = userInfo.Substring(colonIdx + 1);

                    var unescapedUser = Uri.UnescapeDataString(user);
                    var unescapedPass = Uri.UnescapeDataString(pass);

                    var encodedUser = Uri.EscapeDataString(unescapedUser);
                    var encodedPass = Uri.EscapeDataString(unescapedPass);

                    return $"{scheme}{encodedUser}:{encodedPass}@{hosts}{rest}";
                }
                else
                {
                    var unescapedUser = Uri.UnescapeDataString(userInfo);
                    var encodedUser = Uri.EscapeDataString(unescapedUser);
                    return $"{scheme}{encodedUser}@{hosts}{rest}";
                }
            }
            catch
            {
                return connectionString;
            }
        }
    }
}
