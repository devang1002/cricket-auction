using System;
using System.Collections.Generic;
using System.Text;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Builder;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi;
using MongoDB.EntityFrameworkCore.Extensions;
using Serilog;
using CricketAuction.API.Middleware;
using CricketAuction.Application;
using CricketAuction.Infrastructure;
using CricketAuction.Infrastructure.Hubs;
using CricketAuction.Persistence;
using CricketAuction.Persistence.Context;

// Configure Serilog
Log.Logger = new LoggerConfiguration()
    .MinimumLevel.Information()
    .WriteTo.Console()
    .WriteTo.File("logs/cricket_ecosystem-.log", rollingInterval: RollingInterval.Day)
    .CreateLogger();

try
{
    Log.Information("Starting Unified Cricket Ecosystem API (Auction + CricHeroes) host...");

    var builder = WebApplication.CreateBuilder(args);
    
    // Listen on dynamic cloud port (e.g. Render, Railway)
    var cloudPort = Environment.GetEnvironmentVariable("PORT");
    if (!string.IsNullOrEmpty(cloudPort))
    {
        builder.WebHost.UseUrls($"http://0.0.0.0:{cloudPort}");
    }

    builder.Host.UseSerilog();

    // In-memory caching and response compression for maximum API throughput
    builder.Services.AddMemoryCache();
    builder.Services.AddResponseCompression(options =>
    {
        options.EnableForHttps = true;
    });

    // 1. Add Cricket Auction Core Layer Services
    builder.Services.AddApplicationServices();
    builder.Services.AddPersistenceServices(builder.Configuration);
    builder.Services.AddInfrastructureServices(builder.Configuration);

    // 2. Add CricHeroes Persistence & Infrastructure Services
    builder.Services.AddDbContext<CricketHeroes.Infrastructure.Data.CricketHeroesDbContext>((serviceProvider, options) =>
    {
        var mongoClient = serviceProvider.GetRequiredService<MongoDB.Driver.IMongoClient>();
        var databaseName = builder.Configuration["DatabaseName"] ?? "CricketEcosystemDb";
        options.UseMongoDB(mongoClient, databaseName);
    });

    builder.Services.AddScoped(typeof(CricketHeroes.Application.Interfaces.IRepository<>), typeof(CricketHeroes.Infrastructure.Repositories.Repository<>));
    builder.Services.AddScoped<CricketHeroes.Application.Interfaces.IUnitOfWork, CricketHeroes.Infrastructure.Repositories.UnitOfWork>();

    builder.Services.AddScoped<CricketHeroes.Application.Interfaces.IAuthService, CricketHeroes.Infrastructure.Services.AuthService>();
    builder.Services.AddScoped<CricketHeroes.Application.Interfaces.IPlayerService, CricketHeroes.Infrastructure.Services.PlayerService>();
    builder.Services.AddScoped<CricketHeroes.Application.Interfaces.ITeamService, CricketHeroes.Infrastructure.Services.TeamService>();
    builder.Services.AddScoped<CricketHeroes.Application.Interfaces.ITournamentService, CricketHeroes.Infrastructure.Services.TournamentService>();
    builder.Services.AddScoped<CricketHeroes.Application.Interfaces.IMatchService, CricketHeroes.Infrastructure.Services.MatchService>();
    builder.Services.AddScoped<CricketHeroes.Application.Interfaces.ILiveMatchService, CricketHeroes.Infrastructure.Services.LiveMatchService>();
    builder.Services.AddScoped<CricketHeroes.Application.Interfaces.IHeroScoreService, CricketHeroes.Infrastructure.Services.HeroScoreService>();
    builder.Services.AddScoped<CricketHeroes.Application.Interfaces.IRankingService, CricketHeroes.Infrastructure.Services.RankingService>();
    builder.Services.AddScoped<CricketHeroes.Application.Interfaces.IAchievementService, CricketHeroes.Infrastructure.Services.AchievementService>();
    builder.Services.AddScoped<CricketHeroes.Application.Interfaces.IRecordService, CricketHeroes.Infrastructure.Services.RecordService>();
    builder.Services.AddScoped<CricketHeroes.Application.Interfaces.INewsService, CricketHeroes.Infrastructure.Services.NewsService>();
    builder.Services.AddScoped<CricketHeroes.Application.Interfaces.IFavoriteService, CricketHeroes.Infrastructure.Services.FavoriteService>();
    builder.Services.AddScoped<CricketHeroes.Application.Interfaces.INotificationService, CricketHeroes.Infrastructure.Services.NotificationService>();
    builder.Services.AddScoped<CricketHeroes.Application.Interfaces.IDashboardService, CricketHeroes.Infrastructure.Services.DashboardService>();
    builder.Services.AddScoped<CricketHeroes.Application.Interfaces.ISearchService, CricketHeroes.Infrastructure.Services.SearchService>();
    builder.Services.AddScoped<CricketHeroes.Application.Interfaces.ISettingsService, CricketHeroes.Infrastructure.Services.SettingsService>();
    builder.Services.AddScoped<CricketHeroes.Application.Interfaces.IAuditLogService, CricketHeroes.Infrastructure.Services.AuditLogService>();
    builder.Services.AddScoped<CricketHeroes.Application.Interfaces.IFileStorageService, CricketHeroes.Infrastructure.Services.FileStorageService>();
    builder.Services.AddScoped<CricketHeroes.Application.Interfaces.ICricketDataProvider, CricketHeroes.Infrastructure.Services.DatabaseCricketDataProvider>();
    builder.Services.AddHostedService<CricketAuction.API.Services.MatchSchedulerHostedService>();

    // 3. Add SignalR
    builder.Services.AddSignalR();

    // 4. Add Unified Controllers (CricketAuction + CricketHeroes)
    builder.Services.AddControllers()
        .AddApplicationPart(typeof(CricketHeroes.API.Controllers.MatchesController).Assembly)
        .AddJsonOptions(options =>
        {
            options.JsonSerializerOptions.PropertyNamingPolicy = System.Text.Json.JsonNamingPolicy.CamelCase;
            options.JsonSerializerOptions.ReferenceHandler = System.Text.Json.Serialization.ReferenceHandler.IgnoreCycles;
        });

    // 5. Configure JWT Authentication for both Auction and CricHeroes tokens
    var jwtSecret = builder.Configuration["Jwt:SecretKey"] ?? "super_secret_cricket_auction_management_system_key_2027_!@#$_super_secure_key_12345";
    var heroesJwtSecret = builder.Configuration["Jwt:Key"] ?? "CricketHeroesSuperSecretSecretKey2026!DefaultKeyAtLeast32CharsLongMustBeSecure";
    var jwtIssuer = builder.Configuration["Jwt:Issuer"] ?? "CricketAuctionAPI";
    var jwtAudience = builder.Configuration["Jwt:Audience"] ?? "CricketAuctionClients";

    builder.Services.AddAuthentication(options =>
    {
        options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
        options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
    })
    .AddJwtBearer(options =>
    {
        options.RequireHttpsMetadata = false;
        options.SaveToken = true;
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuerSigningKey = true,
            IssuerSigningKeys = new[]
            {
                new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSecret)),
                new SymmetricSecurityKey(Encoding.UTF8.GetBytes(heroesJwtSecret))
            },
            ValidateIssuer = false, // Allow both Auction and Heroes issuers
            ValidateAudience = false,
            ValidateLifetime = true,
            ClockSkew = TimeSpan.Zero
        };

        // Support SignalR JWT auth via query string
        options.Events = new JwtBearerEvents
        {
            OnMessageReceived = context =>
            {
                var accessToken = context.Request.Query["access_token"];
                var path = context.HttpContext.Request.Path;
                if (!string.IsNullOrEmpty(accessToken) && path.StartsWithSegments("/hubs/auction"))
                {
                    context.Token = accessToken;
                }
                return Task.CompletedTask;
            }
        };
    });

    // 6. Authorization Policies (supporting both Auction & Heroes roles)
    builder.Services.AddAuthorization(options =>
    {
        options.AddPolicy("SuperAdminOnly", policy => policy.RequireRole("SuperAdmin"));
        options.AddPolicy("AdminAccess", policy => policy.RequireRole("SuperAdmin", "Admin"));
        options.AddPolicy("ContentManagerAccess", policy => policy.RequireRole("SuperAdmin", "Admin", "ContentManager"));
    });

    // 7. Configure CORS (allow all origins with credentials for local dev, mobile & SignalR)
    builder.Services.AddCors(options =>
    {
        options.AddDefaultPolicy(policy =>
        {
            policy.SetIsOriginAllowed(_ => true)
                  .AllowAnyHeader()
                  .AllowAnyMethod()
                  .AllowCredentials();
        });
    });

    // 8. Configure Swagger/OpenAPI
    builder.Services.AddEndpointsApiExplorer();
    builder.Services.AddSwaggerGen(c =>
    {
        c.SwaggerDoc("v1", new OpenApiInfo
        {
            Title = "Cricket Unified Platform API (Cricket Auction & CricHeroes)",
            Version = "v1",
            Description = "Unified REST & Real-time API serving both Cricket Auction Management & CricHeroes Ecosystem"
        });

        c.ResolveConflictingActions(apiDescriptions => apiDescriptions.First());

        c.CustomSchemaIds(type => type.FullName ?? type.Name);

        c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
        {
            Description = "JWT Authorization header using the Bearer scheme. Example: \"Bearer {token}\"",
            Name = "Authorization",
            In = ParameterLocation.Header,
            Type = SecuritySchemeType.Http,
            Scheme = "Bearer",
            BearerFormat = "JWT"
        });

        c.AddSecurityRequirement(_ => new OpenApiSecurityRequirement
        {
            {
                new OpenApiSecuritySchemeReference("Bearer"),
                new List<string>()
            }
        });
    });

    var app = builder.Build();

    // Initialize Database and Seed Data for both Auction and CricHeroes
    using (var scope = app.Services.CreateScope())
    {
        var services = scope.ServiceProvider;
        try
        {
            var mongoClient = services.GetService<MongoDB.Driver.IMongoClient>();
            if (mongoClient != null)
            {
                var dbName = builder.Configuration["DatabaseName"] ?? "CricketEcosystemDb";
                var db = mongoClient.GetDatabase(dbName);
                
                // Backfill Auction_Players to prevent missing non-nullable property errors in EF Core
                var playersCol = db.GetCollection<MongoDB.Bson.BsonDocument>("Auction_Players");
                await playersCol.UpdateManyAsync(
                    MongoDB.Driver.Builders<MongoDB.Bson.BsonDocument>.Filter.Exists("IsDeleted", false),
                    MongoDB.Driver.Builders<MongoDB.Bson.BsonDocument>.Update.Set("IsDeleted", false));
                await playersCol.UpdateManyAsync(
                    MongoDB.Driver.Builders<MongoDB.Bson.BsonDocument>.Filter.Exists("IsActive", false),
                    MongoDB.Driver.Builders<MongoDB.Bson.BsonDocument>.Update.Set("IsActive", true));
                await playersCol.UpdateManyAsync(
                    MongoDB.Driver.Builders<MongoDB.Bson.BsonDocument>.Filter.Exists("IsOverseas", false),
                    MongoDB.Driver.Builders<MongoDB.Bson.BsonDocument>.Update.Set("IsOverseas", false));
                await playersCol.UpdateManyAsync(
                    MongoDB.Driver.Builders<MongoDB.Bson.BsonDocument>.Filter.Exists("WicketKeeper", false),
                    MongoDB.Driver.Builders<MongoDB.Bson.BsonDocument>.Update.Set("WicketKeeper", false));
                await playersCol.UpdateManyAsync(
                    MongoDB.Driver.Builders<MongoDB.Bson.BsonDocument>.Filter.Exists("Country", false),
                    MongoDB.Driver.Builders<MongoDB.Bson.BsonDocument>.Update.Set("Country", "India"));

                string[] collections = { "Auction_Teams", "Auction_Auctions", "Auction_Seasons", "Auction_Users", "Auction_AuditLogs", "Auction_PlayerCategories", "Auction_PlayerRegistrations", "Auction_TeamSquads", "Auction_Queues" };
                foreach (var colName in collections)
                {
                    try
                    {
                        var col = db.GetCollection<MongoDB.Bson.BsonDocument>(colName);
                        await col.UpdateManyAsync(
                            MongoDB.Driver.Builders<MongoDB.Bson.BsonDocument>.Filter.Exists("IsDeleted", false),
                            MongoDB.Driver.Builders<MongoDB.Bson.BsonDocument>.Update.Set("IsDeleted", false));
                    }
                    catch
                    {
                    }
                }

                // Backfill Heroes_MatchInnings to prevent missing non-nullable property errors in EF Core
                var inningsCol = db.GetCollection<MongoDB.Bson.BsonDocument>("Heroes_MatchInnings");
                var intFields = new[] { "TotalRuns", "Wickets", "Extras", "Byes", "LegByes", "Wides", "NoBalls", "PenaltyRuns" };
                foreach (var field in intFields)
                {
                    var filter = MongoDB.Driver.Builders<MongoDB.Bson.BsonDocument>.Filter.Or(
                        MongoDB.Driver.Builders<MongoDB.Bson.BsonDocument>.Filter.Exists(field, false),
                        MongoDB.Driver.Builders<MongoDB.Bson.BsonDocument>.Filter.Eq(field, MongoDB.Bson.BsonNull.Value));
                    await inningsCol.UpdateManyAsync(
                        filter,
                        MongoDB.Driver.Builders<MongoDB.Bson.BsonDocument>.Update.Set(field, 0));
                }
                await inningsCol.UpdateManyAsync(
                    MongoDB.Driver.Builders<MongoDB.Bson.BsonDocument>.Filter.Or(
                        MongoDB.Driver.Builders<MongoDB.Bson.BsonDocument>.Filter.Exists("Overs", false),
                        MongoDB.Driver.Builders<MongoDB.Bson.BsonDocument>.Filter.Eq("Overs", MongoDB.Bson.BsonNull.Value)),
                    MongoDB.Driver.Builders<MongoDB.Bson.BsonDocument>.Update.Set("Overs", 0m));
                await inningsCol.UpdateManyAsync(
                    MongoDB.Driver.Builders<MongoDB.Bson.BsonDocument>.Filter.Or(
                        MongoDB.Driver.Builders<MongoDB.Bson.BsonDocument>.Filter.Exists("IsDeclared", false),
                        MongoDB.Driver.Builders<MongoDB.Bson.BsonDocument>.Filter.Eq("IsDeclared", MongoDB.Bson.BsonNull.Value)),
                    MongoDB.Driver.Builders<MongoDB.Bson.BsonDocument>.Update.Set("IsDeclared", false));
                await inningsCol.UpdateManyAsync(
                    MongoDB.Driver.Builders<MongoDB.Bson.BsonDocument>.Filter.Or(
                        MongoDB.Driver.Builders<MongoDB.Bson.BsonDocument>.Filter.Exists("IsCompleted", false),
                        MongoDB.Driver.Builders<MongoDB.Bson.BsonDocument>.Filter.Eq("IsCompleted", MongoDB.Bson.BsonNull.Value)),
                    MongoDB.Driver.Builders<MongoDB.Bson.BsonDocument>.Update.Set("IsCompleted", false));
            }

            var auctionDbContext = services.GetRequiredService<CricketAuctionDbContext>();
            await CricketAuction.Persistence.Seed.DbInitializer.SeedAsync(auctionDbContext);
            Log.Information("Cricket Auction database schema ensured and seed data populated.");

            await CricketHeroes.API.Data.DbInitializer.InitializeAsync(services);
            Log.Information("CricHeroes database schema ensured and seed data populated.");
        }
        catch (Exception ex)
        {
            Log.Error(ex, "An error occurred while initializing database seed data: {Message}", ex.Message);
        }
    }

    // Middleware Pipeline
    app.UseMiddleware<ExceptionMiddleware>();
    app.UseResponseCompression();

    app.UseSwagger();
    app.UseSwaggerUI(c =>
    {
        c.SwaggerEndpoint("/swagger/v1/swagger.json", "Cricket Unified Platform API v1");
        c.RoutePrefix = "swagger";
    });

    app.UseStaticFiles();
    app.UseRouting();

    app.UseCors();

    app.UseAuthentication();
    app.UseAuthorization();

    app.MapControllers();
    app.MapHub<AuctionHub>("/hubs/auction");

    app.Run();
}
catch (Exception ex)
{
    Log.Fatal(ex, "Cricket Unified Platform API host terminated unexpectedly.");
}
finally
{
    Log.CloseAndFlush();
}
