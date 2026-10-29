using System;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using CricketHeroes.Application.Interfaces;

namespace CricketAuction.API.Services
{
    /// <summary>
    /// Background service that checks scheduled/upcoming cricket matches every 15 seconds
    /// and automatically starts them as "Live" when their scheduled date & time has arrived.
    /// All match data and team player squads are fetched from the database.
    /// </summary>
    public class MatchSchedulerHostedService : BackgroundService
    {
        private readonly IServiceProvider _serviceProvider;
        private readonly ILogger<MatchSchedulerHostedService> _logger;

        public MatchSchedulerHostedService(IServiceProvider serviceProvider, ILogger<MatchSchedulerHostedService> logger)
        {
            _serviceProvider = serviceProvider;
            _logger = logger;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            _logger.LogInformation("MatchSchedulerHostedService initialized and monitoring scheduled matches.");

            // Wait 3 seconds on startup before initial poll
            try
            {
                await Task.Delay(3000, stoppingToken);
            }
            catch (OperationCanceledException)
            {
                return;
            }

            using var timer = new PeriodicTimer(TimeSpan.FromSeconds(15));

            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    using var scope = _serviceProvider.CreateScope();
                    var matchService = scope.ServiceProvider.GetRequiredService<IMatchService>();
                    int autoStartedCount = await matchService.AutoStartScheduledMatchesAsync(stoppingToken);
                    if (autoStartedCount > 0)
                    {
                        _logger.LogInformation("MatchSchedulerHostedService: Successfully auto-started {Count} scheduled match(es) to Live status.", autoStartedCount);
                    }
                }
                catch (OperationCanceledException)
                {
                    break;
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "MatchSchedulerHostedService: Error checking or auto-starting scheduled matches.");
                }

                try
                {
                    if (!await timer.WaitForNextTickAsync(stoppingToken))
                    {
                        break;
                    }
                }
                catch (OperationCanceledException)
                {
                    break;
                }
            }

            _logger.LogInformation("MatchSchedulerHostedService stopped.");
        }
    }
}
