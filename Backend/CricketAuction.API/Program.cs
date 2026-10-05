using System;
using System.Text;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Builder;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi;
using Serilog;
using CricketAuction.API.Middleware;
using CricketAuction.Application;
using CricketAuction.Infrastructure;
using CricketAuction.Infrastructure.Hubs;
using CricketAuction.Persistence;
using CricketAuction.Persistence.Context;
using CricketAuction.Persistence.Seed;

// Configure Serilog
Log.Logger = new LoggerConfiguration()
    .MinimumLevel.Information()
    .WriteTo.Console()
    .WriteTo.File("logs/cricket_auction-.log", rollingInterval: RollingInterval.Day)
    .CreateLogger();

try
{
    Log.Information("Starting Cricket Auction Management System API host...");

    var builder = WebApplication.CreateBuilder(args);
    builder.WebHost.UseUrls("http://localhost:5000", "http://localhost:5188");

    builder.Host.UseSerilog();

    // 1. Add Layer Services
    builder.Services.AddApplicationServices();
    builder.Services.AddPersistenceServices(builder.Configuration);
    builder.Services.AddInfrastructureServices(builder.Configuration);

    // 2. Add SignalR
    builder.Services.AddSignalR();

    // 3. Add Controllers
    builder.Services.AddControllers()
        .AddJsonOptions(options =>
        {
            options.JsonSerializerOptions.ReferenceHandler = System.Text.Json.Serialization.ReferenceHandler.IgnoreCycles;
        });

    // 4. Configure JWT Authentication
    var jwtSecret = builder.Configuration["Jwt:SecretKey"] ?? "super_secret_cricket_auction_management_system_key_2027_!@#$_super_secure_key_12345";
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
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSecret)),
            ValidateIssuer = true,
            ValidIssuer = jwtIssuer,
            ValidateAudience = true,
            ValidAudience = jwtAudience,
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

    // 5. Configure CORS
    builder.Services.AddCors(options =>
    {
        options.AddPolicy("AllowReactApp", policy =>
        {
            policy.WithOrigins(
                    "http://localhost:5173",
                    "http://localhost:5174",
                    "http://localhost:3000",
                    "http://127.0.0.1:5173",
                    "http://127.0.0.1:5174")
                  .AllowAnyHeader()
                  .AllowAnyMethod()
                  .AllowCredentials();
        });
    });

    // 6. Configure Swagger/OpenAPI with Bearer token authorization
    builder.Services.AddEndpointsApiExplorer();
    builder.Services.AddSwaggerGen(c =>
    {
        c.SwaggerDoc("v1", new OpenApiInfo
        {
            Title = "Cricket Auction Management System API",
            Version = "v1",
            Description = "Comprehensive Enterprise-grade REST & Real-time SignalR API for Cricket League Auctions"
        });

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

    // Initialize Database and Seed Data
    using (var scope = app.Services.CreateScope())
    {
        var services = scope.ServiceProvider;
        try
        {
            var dbContext = services.GetRequiredService<CricketAuctionDbContext>();
            await DbInitializer.SeedAsync(dbContext);
            Log.Information("Database schema ensured and demo seed data successfully populated.");
        }
        catch (Exception ex)
        {
            Log.Error(ex, "An error occurred while seeding the database: {Message}", ex.Message);
        }
    }

    // Middleware Pipeline
    app.UseMiddleware<ExceptionMiddleware>();

    app.UseSwagger();
    app.UseSwaggerUI(c =>
    {
        c.SwaggerEndpoint("/swagger/v1/swagger.json", "Cricket Auction API v1");
        c.RoutePrefix = "swagger";
    });

    app.UseRouting();

    app.UseCors("AllowReactApp");

    app.UseAuthentication();
    app.UseAuthorization();

    app.MapControllers();
    app.MapHub<AuctionHub>("/hubs/auction");

    app.Run();
}
catch (Exception ex)
{
    Log.Fatal(ex, "Cricket Auction API host terminated unexpectedly.");
}
finally
{
    Log.CloseAndFlush();
}
