using System;
using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Builder;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi;
using CricketHeroes.API.Data;
using CricketHeroes.API.Middleware;
using CricketHeroes.Application.Interfaces;
using CricketHeroes.Infrastructure.Data;
using CricketHeroes.Infrastructure.Repositories;
using CricketHeroes.Infrastructure.Services;

var builder = WebApplication.CreateBuilder(args);

// Set hosting URLs for Cricket Heroes backend
builder.WebHost.UseUrls("http://localhost:5050", "http://localhost:5199");

// 1. Single MongoDB Database Connection
var rawConnectionString = builder.Configuration.GetConnectionString("MongoDbConnection") 
    ?? builder.Configuration.GetConnectionString("DefaultConnection") 
    ?? "mongodb://localhost:27017";
var databaseName = builder.Configuration.GetValue<string>("DatabaseName") ?? "CricketEcosystemDb";
var connectionString = NormalizeMongoConnectionString(rawConnectionString);

try
{
    var mongoClient = new MongoDB.Driver.MongoClient(connectionString);
    var db = mongoClient.GetDatabase(databaseName);
    db.RunCommand<MongoDB.Bson.BsonDocument>(new MongoDB.Bson.BsonDocument("ping", 1));
    Console.WriteLine($"🍃 [CricketHeroes] Successfully connected to MongoDB Database: '{databaseName}'");

    builder.Services.AddSingleton<MongoDB.Driver.IMongoClient>(mongoClient);
    builder.Services.AddDbContext<CricketHeroesDbContext>(options =>
    {
        options.UseMongoDB(mongoClient, databaseName);
    });
}
catch (Exception ex)
{
    Console.WriteLine($"❌ [CricketHeroes] Failed to connect to MongoDB Database '{databaseName}'. Error: {ex.Message}");
    throw;
}

// 2. Dependency Injection - Repositories & Services
builder.Services.AddScoped(typeof(IRepository<>), typeof(Repository<>));
builder.Services.AddScoped<IUnitOfWork, UnitOfWork>();

builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IPlayerService, PlayerService>();
builder.Services.AddScoped<ITeamService, TeamService>();
builder.Services.AddScoped<ITournamentService, TournamentService>();
builder.Services.AddScoped<IMatchService, MatchService>();
builder.Services.AddScoped<ILiveMatchService, LiveMatchService>();
builder.Services.AddScoped<IHeroScoreService, HeroScoreService>();
builder.Services.AddScoped<IRankingService, RankingService>();
builder.Services.AddScoped<IAchievementService, AchievementService>();
builder.Services.AddScoped<IRecordService, RecordService>();
builder.Services.AddScoped<INewsService, NewsService>();
builder.Services.AddScoped<IFavoriteService, FavoriteService>();
builder.Services.AddScoped<INotificationService, NotificationService>();
builder.Services.AddScoped<IDashboardService, DashboardService>();
builder.Services.AddScoped<ISearchService, SearchService>();
builder.Services.AddScoped<ISettingsService, SettingsService>();
builder.Services.AddScoped<IAuditLogService, AuditLogService>();
builder.Services.AddScoped<IFileStorageService, FileStorageService>();
builder.Services.AddScoped<ICricketDataProvider, DatabaseCricketDataProvider>();

// 3. JWT Bearer Authentication
var jwtKey = builder.Configuration["Jwt:Key"] ?? "CricketHeroesSuperSecretSecretKey2026!DefaultKeyAtLeast32CharsLongMustBeSecure";
var jwtIssuer = builder.Configuration["Jwt:Issuer"] ?? "CricketHeroesAPI";
var jwtAudience = builder.Configuration["Jwt:Audience"] ?? "CricketHeroesClients";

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
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey)),
        ValidateIssuer = true,
        ValidIssuer = jwtIssuer,
        ValidateAudience = true,
        ValidAudience = jwtAudience,
        ValidateLifetime = true,
        ClockSkew = TimeSpan.Zero
    };
});

builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("SuperAdminOnly", policy => policy.RequireRole("SuperAdmin"));
    options.AddPolicy("AdminAccess", policy => policy.RequireRole("SuperAdmin", "Admin"));
    options.AddPolicy("ContentManagerAccess", policy => policy.RequireRole("SuperAdmin", "Admin", "ContentManager"));
});

// 4. CORS Policy
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        policy.WithOrigins(
                "http://localhost:5173", 
                "http://localhost:5174",
                "http://localhost:5175",
                "http://localhost:3000", 
                "http://127.0.0.1:5173", 
                "http://127.0.0.1:5174",
                "http://127.0.0.1:5175")
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials();
    });
});

// 5. Controllers & JSON Options
builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.PropertyNamingPolicy = System.Text.Json.JsonNamingPolicy.CamelCase;
        options.JsonSerializerOptions.ReferenceHandler = System.Text.Json.Serialization.ReferenceHandler.IgnoreCycles;
    });

// 6. Swagger API Documentation
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

// Configure Middleware Pipeline
app.UseMiddleware<GlobalExceptionMiddleware>();

app.UseSwagger();
app.UseSwaggerUI(c =>
{
    c.SwaggerEndpoint("/swagger/v1/swagger.json", "Cricket Heroes API v1");
    c.RoutePrefix = "swagger";
});

app.UseStaticFiles();
app.UseRouting();

app.UseCors("AllowFrontend");

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

// Auto-seed and initialize database
await DbInitializer.InitializeAsync(app.Services);

app.Run();

static string NormalizeMongoConnectionString(string connectionString)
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
