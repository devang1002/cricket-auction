using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using CricketAuction.Application.Interfaces.Services;
using CricketAuction.Infrastructure.Auth;
using CricketAuction.Infrastructure.Hubs;
using CricketAuction.Infrastructure.Services;

namespace CricketAuction.Infrastructure
{
    public static class DependencyInjection
    {
        public static IServiceCollection AddInfrastructureServices(this IServiceCollection services, IConfiguration configuration)
        {
            services.AddSingleton<IHttpContextAccessor, HttpContextAccessor>();
            services.AddScoped<ICurrentUserService, CurrentUserService>();
            services.AddScoped<IJwtService, JwtService>();
            services.AddScoped<IAuctionBroadcaster, AuctionBroadcaster>();

            // Service registrations
            services.AddScoped<IAuthService, AuthService>();
            services.AddScoped<ISeasonService, SeasonService>();
            services.AddScoped<IAuctionService, AuctionService>();
            services.AddScoped<IBiddingService, BiddingService>();
            services.AddScoped<ITeamService, TeamService>();
            services.AddScoped<ISquadService, SquadService>();
            services.AddScoped<IPurseService, PurseService>();
            services.AddScoped<IPlayerService, PlayerService>();
            services.AddScoped<IRetentionService, RetentionService>();
            services.AddScoped<IReportService, ReportService>();
            services.AddScoped<INotificationService, NotificationService>();
            services.AddScoped<IAuditService, AuditService>();
            services.AddScoped<ISystemSettingService, SystemSettingService>();

            return services;
        }
    }
}
