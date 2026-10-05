using System;
using System.Threading.Tasks;
using Microsoft.AspNetCore.SignalR;
using CricketAuction.Application.DTOs.AuditAndNotification;
using CricketAuction.Application.DTOs.Bidding;
using CricketAuction.Application.DTOs.Team;
using CricketAuction.Application.Interfaces.Services;
using CricketAuction.Domain.Enums;

namespace CricketAuction.Infrastructure.Hubs
{
    public class AuctionHub : Hub
    {
        public async Task JoinAuction(int auctionId)
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, $"auction-{auctionId}");
        }

        public async Task LeaveAuction(int auctionId)
        {
            await Groups.RemoveFromGroupAsync(Context.ConnectionId, $"auction-{auctionId}");
        }

        public async Task JoinTeam(int teamId)
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, $"team-{teamId}");
        }

        public async Task LeaveTeam(int teamId)
        {
            await Groups.RemoveFromGroupAsync(Context.ConnectionId, $"team-{teamId}");
        }

        public async Task JoinTeamGroup(int teamId)
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, $"team-{teamId}");
        }

        public async Task LeaveTeamGroup(int teamId)
        {
            await Groups.RemoveFromGroupAsync(Context.ConnectionId, $"team-{teamId}");
        }

        public async Task SendLiveMessage(int auctionId, string user, string message)
        {
            await Clients.Group($"auction-{auctionId}").SendAsync("ReceiveAuctionChat", new
            {
                User = user,
                Message = message,
                Timestamp = DateTime.UtcNow
            });
        }
    }

    public class AuctionBroadcaster : IAuctionBroadcaster
    {
        private readonly IHubContext<AuctionHub> _hubContext;

        public AuctionBroadcaster(IHubContext<AuctionHub> hubContext)
        {
            _hubContext = hubContext;
        }

        public async Task BroadcastBidPlacedAsync(int auctionId, BidResponseDto bid)
        {
            await _hubContext.Clients.Group($"auction-{auctionId}").SendAsync("BidPlaced", bid);
        }

        public async Task BroadcastPlayerChangedAsync(int auctionId, LiveAuctionStateDto state)
        {
            await _hubContext.Clients.Group($"auction-{auctionId}").SendAsync("PlayerChanged", state);
        }

        public async Task BroadcastAuctionStatusChangedAsync(int auctionId, AuctionStatus status, string message)
        {
            await _hubContext.Clients.Group($"auction-{auctionId}").SendAsync("AuctionStatusChanged", new
            {
                AuctionId = auctionId,
                Status = status.ToString(),
                Message = message,
                Timestamp = DateTime.UtcNow
            });
        }

        public async Task BroadcastPlayerSoldAsync(int auctionId, AuctionResultDto result)
        {
            await _hubContext.Clients.Group($"auction-{auctionId}").SendAsync("PlayerSold", result);
        }

        public async Task BroadcastPlayerUnsoldAsync(int auctionId, AuctionResultDto result)
        {
            await _hubContext.Clients.Group($"auction-{auctionId}").SendAsync("PlayerUnsold", result);
        }

        public async Task BroadcastTimerTickAsync(int auctionId, int remainingSeconds, bool isPaused, bool? isDisabled = null)
        {
            await _hubContext.Clients.Group($"auction-{auctionId}").SendAsync("TimerUpdated", new
            {
                AuctionId = auctionId,
                RemainingSeconds = remainingSeconds,
                IsPaused = isPaused,
                IsDisabled = isDisabled ?? (remainingSeconds == 0 && isPaused)
            });
        }

        public async Task BroadcastPurseUpdatedAsync(int teamId, TeamDto team)
        {
            await _hubContext.Clients.Group($"team-{teamId}").SendAsync("PurseUpdated", team);
            // Also broadcast to public auction group so team purse board updates
            await _hubContext.Clients.All.SendAsync("TeamPurseUpdated", team);
        }

        public async Task SendUserNotificationAsync(int userId, NotificationDto notification)
        {
            await _hubContext.Clients.User(userId.ToString()).SendAsync("ReceiveNotification", notification);
        }

        public async Task SendTeamNotificationAsync(int teamId, NotificationDto notification)
        {
            await _hubContext.Clients.Group($"team-{teamId}").SendAsync("ReceiveNotification", notification);
        }
    }
}
