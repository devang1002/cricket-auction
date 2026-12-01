using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using AutoMapper;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using CricketAuction.Application.Common;
using CricketAuction.Application.DTOs.Bidding;
using CricketAuction.Application.DTOs.Player;
using CricketAuction.Application.DTOs.SeasonAndAuction;
using CricketAuction.Application.DTOs.Team;
using CricketAuction.Application.Interfaces.Repositories;
using CricketAuction.Application.Interfaces.Services;
using CricketAuction.Domain.Entities;
using CricketAuction.Domain.Enums;

namespace CricketAuction.Infrastructure.Services
{
    public class BiddingService : IBiddingService
    {
        private readonly IUnitOfWork _unitOfWork;
        private readonly IMapper _mapper;
        private readonly ICurrentUserService _currentUserService;
        private readonly IAuctionBroadcaster _broadcaster;
        private readonly INotificationService _notificationService;
        private readonly IAuditService _auditService;
        private readonly IMemoryCache? _cache;

        public BiddingService(
            IUnitOfWork unitOfWork,
            IMapper mapper,
            ICurrentUserService currentUserService,
            IAuctionBroadcaster broadcaster,
            INotificationService notificationService,
            IAuditService auditService,
            IMemoryCache? cache = null)
        {
            _unitOfWork = unitOfWork;
            _mapper = mapper;
            _currentUserService = currentUserService;
            _broadcaster = broadcaster;
            _notificationService = notificationService;
            _auditService = auditService;
            _cache = cache;
        }

        private void InvalidateAuctionCache(int auctionId)
        {
            _cache?.Remove($"auction_live_state_{auctionId}");
        }

        public async Task<ApiResponse<LiveAuctionStateDto>> GetLiveAuctionStateAsync(int auctionId)
        {
            string cacheKey = $"auction_live_state_{auctionId}";
            if (_cache != null && _cache.TryGetValue(cacheKey, out ApiResponse<LiveAuctionStateDto>? cached) && cached != null)
            {
                return cached;
            }
            var auctions = await _unitOfWork.Auctions.GetAsync(
                a => a.Id == auctionId && !a.IsDeleted,
                includes: new List<System.Linq.Expressions.Expression<Func<Auction, object>>>
                {
                    a => a.Rule!,
                    a => a.CurrentPlayer!,
                    a => a.CurrentWinningTeam!,
                    a => a.Season
                }
            );
            var auction = auctions.FirstOrDefault();

            if (auction == null)
            {
                return ApiResponse<LiveAuctionStateDto>.Fail("Auction not found.");
            }

            var rule = auction.Rule ?? (await _unitOfWork.AuctionRules.GetAsync(
                r => r.AuctionId == auctionId,
                includes: new List<System.Linq.Expressions.Expression<Func<AuctionRule, object>>> { r => r.BidIncrementRules }
            )).FirstOrDefault();

            var state = new LiveAuctionStateDto
            {
                AuctionId = auction.Id,
                AuctionName = auction.Name,
                Status = auction.Status,
                CurrentRound = auction.CurrentRound,
                CurrentBid = auction.CurrentBid,
                TimerSeconds = auction.BidTimerSeconds,
                RemainingTimerSeconds = auction.RemainingTimerSeconds,
                IsTimerPaused = auction.IsTimerPaused,
                IsTimerDisabled = auction.BidTimerSeconds == 0,
                IsBiddingOpen = auction.Status == AuctionStatus.Live && auction.CurrentPlayerId.HasValue
            };

            // Current Winning Team
            if (auction.CurrentWinningTeamId.HasValue)
            {
                state.CurrentWinningTeamId = auction.CurrentWinningTeamId.Value;
                var winningTeam = auction.CurrentWinningTeam ?? (await _unitOfWork.Teams.GetByIdAsync(auction.CurrentWinningTeamId.Value));
                if (winningTeam != null)
                {
                    state.CurrentWinningTeamName = winningTeam.TeamName;
                    state.CurrentWinningTeamLogo = winningTeam.Logo;
                    state.CurrentWinningTeamColor = winningTeam.PrimaryColor;
                }
            }

            // Current Spotlight Player
            if (auction.CurrentPlayerId.HasValue)
            {
                var p = auction.CurrentPlayer ?? (await _unitOfWork.Players.GetAsync(
                    pl => pl.Id == auction.CurrentPlayerId.Value,
                    includes: new List<System.Linq.Expressions.Expression<Func<Player, object>>> { pl => pl.CareerStats! }
                )).FirstOrDefault();

                if (p != null)
                {
                    state.CurrentPlayer = _mapper.Map<PlayerDto>(p);
                }

                var regs = await _unitOfWork.PlayerRegistrations.GetAsync(
                    r => r.AuctionId == auctionId && r.PlayerId == auction.CurrentPlayerId.Value,
                    includes: new List<System.Linq.Expressions.Expression<Func<PlayerRegistration, object>>> { r => r.Category }
                );
                var reg = regs.FirstOrDefault();
                if (reg != null)
                {
                    state.CurrentPlayerRegistration = _mapper.Map<PlayerRegistrationDto>(reg);
                    state.BasePrice = reg.BasePrice;

                    // If no active winning team bid exists yet for this spotlight player, sync current bid to player's base price
                    if (!auction.CurrentWinningTeamId.HasValue)
                    {
                        state.CurrentBid = reg.BasePrice;
                        if (auction.CurrentBid != reg.BasePrice)
                        {
                            auction.CurrentBid = reg.BasePrice;
                            await _unitOfWork.Auctions.UpdateAsync(auction);
                            await _unitOfWork.SaveChangesAsync();
                        }
                    }
                }

                // Calculate Next Valid Bid & Quick Options
                state.NextValidBid = CalculateNextBid(state.CurrentBid, state.BasePrice, state.CurrentWinningTeamId.HasValue, rule);
                state.QuickBidOptions = GenerateQuickBidOptions(state.NextValidBid, rule);
            }

            // Recent Bids for this player
            if (auction.CurrentPlayerId.HasValue)
            {
                var bids = await _unitOfWork.AuctionBids.GetAsync(
                    b => b.AuctionId == auctionId && b.PlayerId == auction.CurrentPlayerId.Value && b.IsValid,
                    orderBy: q => q.OrderByDescending(b => b.BidSequence),
                    includes: new List<System.Linq.Expressions.Expression<Func<AuctionBid, object>>>
                    {
                        b => b.Team,
                        b => b.Player
                    }
                );
                state.RecentBids = _mapper.Map<List<BidHistoryDto>>(bids.Take(15).ToList());
            }

            // Team Purses (Only Approved / Active Registered Franchises)
            var teams = await _unitOfWork.Teams.GetAsync(
                t => t.SeasonId == auction.SeasonId && !t.IsDeleted && t.Status,
                orderBy: q => q.OrderByDescending(t => t.CurrentPurse),
                includes: new List<System.Linq.Expressions.Expression<Func<Team, object>>>
                {
                    t => t.SquadMembers
                }
            );
            state.TeamPurses = _mapper.Map<List<TeamDto>>(teams);

            // Recently Sold Players
            var results = await _unitOfWork.AuctionResults.GetAsync(
                r => r.AuctionId == auctionId,
                orderBy: q => q.OrderByDescending(r => r.SoldAt),
                includes: new List<System.Linq.Expressions.Expression<Func<AuctionResult, object>>>
                {
                    r => r.Player,
                    r => r.WinningTeam!
                }
            );
            state.RecentlySoldPlayers = _mapper.Map<List<AuctionResultDto>>(results.Take(10).ToList());

            // Upcoming Players Queue
            var queue = await _unitOfWork.AuctionQueues.GetAsync(
                q => q.AuctionId == auctionId && q.Status == PlayerAuctionStatus.Queued,
                orderBy: q => q.OrderBy(item => item.SetNumber).ThenBy(item => item.OrderIndex),
                includes: new List<System.Linq.Expressions.Expression<Func<AuctionQueue, object>>>
                {
                    q => q.Player
                }
            );
            state.UpcomingPlayers = _mapper.Map<List<AuctionQueueItemDto>>(queue.Take(12).ToList());

            // Summary metrics
            state.TotalSold = results.Count(r => r.ResultType == AuctionResultType.Sold);
            state.TotalUnsold = results.Count(r => r.ResultType == AuctionResultType.Unsold);
            state.TotalRemainingInQueue = queue.Count;
            state.TotalSpent = results.Where(r => r.ResultType == AuctionResultType.Sold).Sum(r => r.FinalPrice);

            var response = ApiResponse<LiveAuctionStateDto>.Ok(state);
            _cache?.Set(cacheKey, response, TimeSpan.FromSeconds(2.0));
            return response;
        }

        public async Task<ApiResponse<BidResponseDto>> PlaceBidAsync(PlaceBidRequestDto request)
        {
            try
            {
                InvalidateAuctionCache(request.AuctionId);
                // 1. Resolve Team Id
            int teamId = 0;
            if (_currentUserService.RoleType == UserRoleType.TeamManager)
            {
                if (request.TeamId.HasValue && request.TeamId.Value > 0)
                {
                    teamId = request.TeamId.Value;
                }
                else if (_currentUserService.TeamId.HasValue)
                {
                    teamId = _currentUserService.TeamId.Value;
                }
                else
                {
                    return ApiResponse<BidResponseDto>.Fail("Please select an approved franchise to place bids.");
                }
            }
            else if (_currentUserService.RoleType == UserRoleType.SuperAdmin || _currentUserService.RoleType == UserRoleType.Admin || _currentUserService.RoleType == UserRoleType.Auctioneer || _currentUserService.RoleType == UserRoleType.MatchOrganizer)
            {
                if (!request.TeamId.HasValue)
                {
                    return ApiResponse<BidResponseDto>.Fail("Please specify the bidding team ID.");
                }
                teamId = request.TeamId.Value;
            }
            else
            {
                return ApiResponse<BidResponseDto>.Fail("Only registered and approved franchise managers can place live bids in the auction.");
            }

            // 2. Fetch Auction & Rule
            var auction = (await _unitOfWork.Auctions.GetAsync(
                a => a.Id == request.AuctionId && !a.IsDeleted,
                includes: new List<System.Linq.Expressions.Expression<Func<Auction, object>>>
                {
                    a => a.Rule!
                }
            )).FirstOrDefault();

            if (auction == null || auction.Status != AuctionStatus.Live)
            {
                return ApiResponse<BidResponseDto>.Fail("Auction is not currently LIVE.");
            }

            if (!auction.CurrentPlayerId.HasValue || auction.CurrentPlayerId.Value != request.PlayerId)
            {
                return ApiResponse<BidResponseDto>.Fail("This player is not currently active in the auction spotlight.");
            }

            // Check if bidding on self
            if (auction.CurrentWinningTeamId.HasValue && auction.CurrentWinningTeamId.Value == teamId)
            {
                return ApiResponse<BidResponseDto>.Fail("Your team already holds the highest bid for this player.");
            }

            // 3. Fetch Team & Squad
            var team = (await _unitOfWork.Teams.GetAsync(
                t => t.Id == teamId && !t.IsDeleted,
                includes: new List<System.Linq.Expressions.Expression<Func<Team, object>>>
                {
                    t => t.SquadMembers,
                    t => t.TeamUsers
                }
            )).FirstOrDefault();

            // If the resolved team is not in this auction's tournament or not found/inactive,
            // attempt to locate the user's approved franchise in this tournament
            if (team == null || !team.Status || team.SeasonId != auction.SeasonId)
            {
                var seasonTeams = await _unitOfWork.Teams.GetAsync(
                    t => t.SeasonId == auction.SeasonId && !t.IsDeleted && t.Status,
                    includes: new List<System.Linq.Expressions.Expression<Func<Team, object>>>
                    {
                        t => t.SquadMembers,
                        t => t.TeamUsers
                    }
                );

                var user = _currentUserService.UserId.HasValue 
                    ? await _unitOfWork.Users.GetByIdAsync(_currentUserService.UserId.Value)
                    : null;

                var userFull = (user?.FullName ?? "").Trim();
                var userName = (_currentUserService.Username ?? "").Trim();
                var userEmail = (_currentUserService.Email ?? "").Trim();
                var emailPrefix = userEmail.Contains('@') ? userEmail.Split('@')[0] : "";

                var matchedTeam = seasonTeams.FirstOrDefault(st =>
                    (request.TeamId.HasValue && st.Id == request.TeamId.Value) ||
                    (_currentUserService.TeamId.HasValue && st.Id == _currentUserService.TeamId.Value) ||
                    (user != null && user.TeamId == st.Id) ||
                    (!string.IsNullOrEmpty(st.OwnerName) && (
                        st.OwnerName.Equals(userFull, StringComparison.OrdinalIgnoreCase) ||
                        st.OwnerName.Equals(userName, StringComparison.OrdinalIgnoreCase) ||
                        st.OwnerName.Equals(emailPrefix, StringComparison.OrdinalIgnoreCase) ||
                        (!string.IsNullOrEmpty(userFull) && userFull.IndexOf(st.OwnerName, StringComparison.OrdinalIgnoreCase) >= 0) ||
                        (!string.IsNullOrEmpty(userFull) && st.OwnerName.IndexOf(userFull, StringComparison.OrdinalIgnoreCase) >= 0)
                    )) ||
                    (!string.IsNullOrEmpty(st.ManagerName) && (
                        st.ManagerName.Equals(userFull, StringComparison.OrdinalIgnoreCase) ||
                        st.ManagerName.Equals(userName, StringComparison.OrdinalIgnoreCase) ||
                        st.ManagerName.Equals(emailPrefix, StringComparison.OrdinalIgnoreCase) ||
                        (!string.IsNullOrEmpty(userFull) && userFull.IndexOf(st.ManagerName, StringComparison.OrdinalIgnoreCase) >= 0) ||
                        (!string.IsNullOrEmpty(userFull) && st.ManagerName.IndexOf(userFull, StringComparison.OrdinalIgnoreCase) >= 0)
                    )) ||
                    (!string.IsNullOrEmpty(st.CreatedBy) && st.CreatedBy.Equals(userName, StringComparison.OrdinalIgnoreCase)) ||
                    (st.TeamUsers != null && _currentUserService.UserId.HasValue && st.TeamUsers.Any(tu => tu.UserId == _currentUserService.UserId.Value))
                );

                if (matchedTeam != null)
                {
                    team = matchedTeam;
                    teamId = matchedTeam.Id;
                }
            }

            if (team == null || !team.Status)
            {
                return ApiResponse<BidResponseDto>.Fail("Franchise not found or is currently inactive / unapproved.");
            }

            if (team.SeasonId != auction.SeasonId)
            {
                return ApiResponse<BidResponseDto>.Fail("Your franchise is not registered for this tournament auction.");
            }

            // Verify that a TeamManager is bidding strictly for their own franchise
            if (_currentUserService.RoleType == UserRoleType.TeamManager)
            {
                var user = _currentUserService.UserId.HasValue 
                    ? await _unitOfWork.Users.GetByIdAsync(_currentUserService.UserId.Value)
                    : null;

                var userFull = (user?.FullName ?? "").Trim();
                var userName = (_currentUserService.Username ?? "").Trim();

                bool isAuthorizedFranchise = 
                    (_currentUserService.TeamId.HasValue && team.Id == _currentUserService.TeamId.Value) ||
                    (user != null && user.TeamId == team.Id) ||
                    (!string.IsNullOrEmpty(team.OwnerName) && (
                        team.OwnerName.Equals(userFull, StringComparison.OrdinalIgnoreCase) ||
                        team.OwnerName.Equals(userName, StringComparison.OrdinalIgnoreCase)
                    )) ||
                    (!string.IsNullOrEmpty(team.ManagerName) && (
                        team.ManagerName.Equals(userFull, StringComparison.OrdinalIgnoreCase) ||
                        team.ManagerName.Equals(userName, StringComparison.OrdinalIgnoreCase)
                    )) ||
                    (!string.IsNullOrEmpty(team.CreatedBy) && team.CreatedBy.Equals(userName, StringComparison.OrdinalIgnoreCase)) ||
                    (team.TeamUsers != null && _currentUserService.UserId.HasValue && team.TeamUsers.Any(tu => tu.UserId == _currentUserService.UserId.Value));

                if (!isAuthorizedFranchise)
                {
                    return ApiResponse<BidResponseDto>.Fail("You are not authorized to place bids on behalf of another franchise.");
                }
            }

            // Fetch Player & Registration
            var player = (await _unitOfWork.Players.GetAsync(
                p => p.Id == request.PlayerId && !p.IsDeleted
            )).FirstOrDefault();

            if (player == null)
            {
                return ApiResponse<BidResponseDto>.Fail("Player not found.");
            }

            var reg = (await _unitOfWork.PlayerRegistrations.GetAsync(
                r => r.AuctionId == request.AuctionId && r.PlayerId == request.PlayerId
            )).FirstOrDefault();

            if (reg != null && reg.AuctionStatus == PlayerAuctionStatus.Sold)
            {
                return ApiResponse<BidResponseDto>.Fail("Player has already been SOLD in this auction.");
            }

            if (reg == null)
            {
                var defaultCategory = (await _unitOfWork.PlayerCategories.GetAllAsync()).FirstOrDefault();
                var catId = defaultCategory?.Id ?? 1;
                var basePrice = defaultCategory?.DefaultBasePrice ?? 5000000m;
                reg = new PlayerRegistration
                {
                    AuctionId = request.AuctionId,
                    PlayerId = request.PlayerId,
                    CategoryId = catId,
                    BasePrice = basePrice,
                    RegistrationStatus = RegistrationStatus.Approved,
                    AuctionStatus = PlayerAuctionStatus.InAuction,
                    SetNumber = 1
                };
                await _unitOfWork.PlayerRegistrations.AddAsync(reg);
                await _unitOfWork.SaveChangesAsync();
            }
            else if (reg.AuctionStatus != PlayerAuctionStatus.InAuction)
            {
                reg.RegistrationStatus = RegistrationStatus.Approved;
                reg.AuctionStatus = PlayerAuctionStatus.InAuction;
                await _unitOfWork.PlayerRegistrations.UpdateAsync(reg);
                await _unitOfWork.SaveChangesAsync();
            }

            // 4. Fetch Auction Rules & Increment Rules
            var rule = auction.Rule ?? (await _unitOfWork.AuctionRules.GetAsync(
                r => r.AuctionId == request.AuctionId,
                includes: new List<System.Linq.Expressions.Expression<Func<AuctionRule, object>>> { r => r.BidIncrementRules }
            )).FirstOrDefault();

            // Check Max Squad Size
            var squadMembers = await _unitOfWork.TeamSquads.GetAsync(
                s => s.TeamId == teamId,
                includes: new List<System.Linq.Expressions.Expression<Func<TeamSquad, object>>> { s => s.Player }
            );

            var currentSquadCount = squadMembers.Count;
            var maxSquad = rule?.MaxSquadSize ?? team.MaxSquadSize;
            if (currentSquadCount >= maxSquad)
            {
                return ApiResponse<BidResponseDto>.Fail($"Team '{team.TeamName}' has already reached maximum squad size of {maxSquad}.");
            }

            // Check Overseas Player Limit
            if (player.IsOverseas)
            {
                var squadPlayerIds = squadMembers.Select(sm => sm.PlayerId).ToList();
                var overseasSquadCount = squadPlayerIds.Any()
                    ? await _unitOfWork.Players.CountAsync(p => squadPlayerIds.Contains(p.Id) && p.IsOverseas)
                    : 0;
                var maxOverseas = rule?.MaxOverseasPlayers ?? team.MaxForeignPlayers;
                if (overseasSquadCount >= maxOverseas)
                {
                    return ApiResponse<BidResponseDto>.Fail($"Team '{team.TeamName}' has reached the overseas limit of {maxOverseas} players.");
                }
            }

            // Check Team Purse Limit
            if (team.CurrentPurse < request.BidAmount)
            {
                return ApiResponse<BidResponseDto>.Fail($"Insufficient purse. Remaining purse: ₹{(team.CurrentPurse / 10000000m):F2} Cr, Bid required: ₹{(request.BidAmount / 10000000m):F2} Cr.");
            }

            // Check Max Bid Per Player
            if (rule?.MaxBidPerPlayer.HasValue == true && request.BidAmount > rule.MaxBidPerPlayer.Value)
            {
                return ApiResponse<BidResponseDto>.Fail($"Bid exceeds the maximum allowed bid per player (₹{(rule.MaxBidPerPlayer.Value / 10000000m):F2} Cr).");
            }

            // Calculate Required Minimum Bid
            decimal currentBidToUse = auction.CurrentWinningTeamId.HasValue ? auction.CurrentBid : reg.BasePrice;
            decimal requiredMinBid = CalculateNextBid(currentBidToUse, reg.BasePrice, auction.CurrentWinningTeamId.HasValue, rule);
            if (request.BidAmount < requiredMinBid)
            {
                string minBidFormatted = requiredMinBid >= 10000000m ? $"₹{(requiredMinBid / 10000000m):F2} Cr" : $"₹{(requiredMinBid / 100000m):F2} Lakh";
                return ApiResponse<BidResponseDto>.Fail($"Invalid bid amount. Minimum valid bid is {minBidFormatted}.");
            }

            // Validate Increment
            decimal increment = CalculateIncrement(currentBidToUse, rule);
            if (increment <= 0) increment = 1000;
            if (auction.CurrentWinningTeamId.HasValue && (request.BidAmount - auction.CurrentBid) % increment != 0 && request.BidAmount < requiredMinBid)
            {
                string incFormatted = increment >= 10000000m ? $"₹{(increment / 10000000m):F2} Cr" : (increment >= 100000m ? $"₹{(increment / 100000m):F2} Lakh" : $"₹{increment:N0}");
                return ApiResponse<BidResponseDto>.Fail($"Bid amount does not match the valid increment of {incFormatted}.");
            }

            // 5. Place Bid (Atomic)
            var previousWinningTeamId = auction.CurrentWinningTeamId;

            var maxSeq = await _unitOfWork.AuctionBids.CountAsync(b => b.AuctionId == request.AuctionId && b.PlayerId == request.PlayerId);
            var bid = new AuctionBid
            {
                AuctionId = request.AuctionId,
                PlayerId = request.PlayerId,
                TeamId = teamId,
                UserId = _currentUserService.UserId,
                BidAmount = request.BidAmount,
                BidSequence = maxSeq + 1,
                BidTime = DateTime.UtcNow,
                IsValid = true
            };

            await _unitOfWork.AuctionBids.AddAsync(bid);

            // Update Auction State
            auction.CurrentBid = request.BidAmount;
            auction.CurrentWinningTeamId = teamId;
            auction.CurrentWinningTeam = null;
            auction.RemainingTimerSeconds = rule?.DefaultBidTimerSeconds ?? 20;
            auction.IsTimerPaused = false;

            await _unitOfWork.Auctions.UpdateAsync(auction);
            await _unitOfWork.SaveChangesAsync();

            string acceptedAmountFormatted = request.BidAmount >= 10000000m ? $"₹{(request.BidAmount / 10000000m):F2} Cr" : $"₹{(request.BidAmount / 100000m):F2} Lakh";
            var responseDto = new BidResponseDto
            {
                Success = true,
                Message = $"Bid of {acceptedAmountFormatted} accepted for {team.TeamName}.",
                BidId = bid.Id,
                AuctionId = auction.Id,
                PlayerId = player.Id,
                TeamId = team.Id,
                TeamName = team.TeamName,
                TeamShortCode = team.ShortCode,
                TeamLogo = team.Logo,
                TeamPrimaryColor = team.PrimaryColor,
                BidAmount = request.BidAmount,
                NextMinimumBid = CalculateNextBid(request.BidAmount, reg.BasePrice, true, rule),
                RemainingTimerSeconds = auction.RemainingTimerSeconds,
                BidTime = bid.BidTime
            };

            // Broadcast via SignalR to ALL viewers & teams
            try
            {
                await _broadcaster.BroadcastBidPlacedAsync(auction.Id, responseDto);
            }
            catch (Exception bEx)
            {
                Console.WriteLine($"[BiddingService] Broadcast error: {bEx.Message}");
            }

            // Notify outbid team if previous bidder existed
            if (previousWinningTeamId.HasValue && previousWinningTeamId.Value != teamId)
            {
                try
                {
                    await _notificationService.CreateNotificationAsync(
                        userId: null,
                        teamId: previousWinningTeamId.Value,
                        title: "Outbid Alert!",
                        message: $"Your team was outbid by {team.TeamName} with a new bid of ₹{(request.BidAmount / 10000000m):F2} Cr for {player.DisplayName}.",
                        type: NotificationType.OutBid,
                        referenceId: player.Id.ToString()
                    );
                }
                catch (Exception nEx)
                {
                    Console.WriteLine($"[BiddingService] Outbid notification error: {nEx.Message}");
                }
            }

                return ApiResponse<BidResponseDto>.Ok(responseDto);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[BiddingService.PlaceBidAsync] Error: {ex.Message}\n{ex.StackTrace}");
                return ApiResponse<BidResponseDto>.Fail($"Unable to place bid: {ex.Message}");
            }
        }

        public async Task<ApiResponse<List<BidHistoryDto>>> GetBidHistoryAsync(int auctionId, int? playerId = null)
        {
            var bids = await _unitOfWork.AuctionBids.GetAsync(
                b => b.AuctionId == auctionId && (!playerId.HasValue || b.PlayerId == playerId.Value),
                orderBy: q => q.OrderByDescending(b => b.BidSequence),
                includes: new List<System.Linq.Expressions.Expression<Func<AuctionBid, object>>>
                {
                    b => b.Player,
                    b => b.Team
                }
            );

            return ApiResponse<List<BidHistoryDto>>.Ok(_mapper.Map<List<BidHistoryDto>>(bids));
        }

        public async Task<ApiResponse<LiveAuctionStateDto>> StartAuctionAsync(int auctionId)
        {
            InvalidateAuctionCache(auctionId);
            var auction = (await _unitOfWork.Auctions.GetAsync(
                a => a.Id == auctionId,
                includes: new List<System.Linq.Expressions.Expression<Func<Auction, object>>> { a => a.Rule! }
            )).FirstOrDefault();

            if (auction == null)
            {
                return ApiResponse<LiveAuctionStateDto>.Fail("Auction not found.");
            }

            // Ensure queue items exist
            var queueItems = (await _unitOfWork.AuctionQueues.GetAsync(q => q.AuctionId == auctionId)).ToList();
            if (!queueItems.Any())
            {
                // Auto-populate queue from approved registrations for this auction or season
                var registrations = (await _unitOfWork.PlayerRegistrations.GetAsync(
                    r => (r.AuctionId == auctionId || (r.Auction != null && r.Auction.SeasonId == auction.SeasonId))
                         && r.RegistrationStatus == RegistrationStatus.Approved && !r.IsDeleted,
                    includes: new List<System.Linq.Expressions.Expression<Func<PlayerRegistration, object>>>
                    {
                        r => r.Category,
                        r => r.Player
                    }
                )).ToList();

                if (registrations.Any())
                {
                    int order = 1;
                    var newQueue = new List<AuctionQueue>();
                    foreach (var reg in registrations.OrderBy(r => r.SetNumber).ThenBy(r => r.SequenceInSet).ThenByDescending(r => r.BasePrice))
                    {
                        newQueue.Add(new AuctionQueue
                        {
                            AuctionId = auctionId,
                            PlayerId = reg.PlayerId,
                            SetNumber = reg.SetNumber > 0 ? reg.SetNumber : (reg.Category?.Sequence ?? 1),
                            OrderIndex = order++,
                            Status = PlayerAuctionStatus.Queued,
                            RoundNumber = 1
                        });
                    }
                    await _unitOfWork.AuctionQueues.AddRangeAsync(newQueue);
                    await _unitOfWork.SaveChangesAsync();
                    queueItems = newQueue;
                }
            }

            // If queue exists but no player is currently Queued or InAuction (e.g. from prior runs)
            var hasActiveQueued = queueItems.Any(q => q.Status == PlayerAuctionStatus.Queued || q.Status == PlayerAuctionStatus.InAuction);
            if (!hasActiveQueued && queueItems.Any())
            {
                var unsoldItems = queueItems.Where(q => q.Status == PlayerAuctionStatus.Unsold).ToList();
                if (unsoldItems.Any())
                {
                    // Re-queue unsold players for Round 2
                    foreach (var item in unsoldItems)
                    {
                        item.Status = PlayerAuctionStatus.Queued;
                        item.RoundNumber = (item.RoundNumber > 0 ? item.RoundNumber : 1) + 1;
                        await _unitOfWork.AuctionQueues.UpdateAsync(item);
                    }
                    await _unitOfWork.SaveChangesAsync();
                }
                else
                {
                    // All were previously completed/sold/skipped: re-queue so auctioneer can re-run
                    foreach (var item in queueItems)
                    {
                        item.Status = PlayerAuctionStatus.Queued;
                        item.RoundNumber = 1;
                        await _unitOfWork.AuctionQueues.UpdateAsync(item);
                    }
                    await _unitOfWork.SaveChangesAsync();
                }
            }

            if (auction.Status == AuctionStatus.Draft || auction.Status == AuctionStatus.Ready)
            {
                auction.BidTimerSeconds = 0;
                auction.RemainingTimerSeconds = 0;
            }
            auction.Status = AuctionStatus.Live;
            auction.IsTimerPaused = auction.BidTimerSeconds == 0;
            await _unitOfWork.Auctions.UpdateAsync(auction);
            await _unitOfWork.SaveChangesAsync();

            // If no spotlight player set, select first queued player
            if (!auction.CurrentPlayerId.HasValue)
            {
                var nextResult = await NextPlayerAsync(auctionId);
                if (nextResult.Success)
                {
                    return nextResult;
                }
            }

            await _broadcaster.BroadcastAuctionStatusChangedAsync(auctionId, AuctionStatus.Live, "The live auction has started!");
            return await GetLiveAuctionStateAsync(auctionId);
        }

        public async Task<ApiResponse<LiveAuctionStateDto>> ResetAuctionAsync(int auctionId)
        {
            InvalidateAuctionCache(auctionId);
            var auction = (await _unitOfWork.Auctions.GetAsync(
                a => a.Id == auctionId,
                includes: new List<System.Linq.Expressions.Expression<Func<Auction, object>>> { a => a.Rule! }
            )).FirstOrDefault();

            if (auction == null)
            {
                return ApiResponse<LiveAuctionStateDto>.Fail("Auction not found.");
            }

            await _unitOfWork.ExecuteTransactionAsync(async () =>
            {
                // 1. Revert winning teams' purses from this auction
                var results = await _unitOfWork.AuctionResults.GetAsync(r => r.AuctionId == auctionId && r.WinningTeamId.HasValue);
                foreach (var res in results)
                {
                    if (res.WinningTeamId.HasValue && res.FinalPrice > 0)
                    {
                        var team = await _unitOfWork.Teams.GetByIdAsync(res.WinningTeamId.Value);
                        if (team != null)
                        {
                            team.CurrentPurse += res.FinalPrice;
                            await _unitOfWork.Teams.UpdateAsync(team);
                        }
                    }
                }

                // 2. Remove squad members acquired in this auction
                var squads = await _unitOfWork.TeamSquads.GetAsync(s => s.AuctionId == auctionId && !s.IsRetained);
                if (squads.Any())
                {
                    await _unitOfWork.TeamSquads.DeleteRangeAsync(squads);
                }

                // 3. Remove purse transactions for this auction
                var purseTxs = await _unitOfWork.TeamPurseTransactions.GetAsync(t => t.AuctionId == auctionId);
                if (purseTxs.Any())
                {
                    await _unitOfWork.TeamPurseTransactions.DeleteRangeAsync(purseTxs);
                }

                // 4. Delete bids and results for this auction
                var bids = await _unitOfWork.AuctionBids.GetAsync(b => b.AuctionId == auctionId);
                if (bids.Any())
                {
                    await _unitOfWork.AuctionBids.DeleteRangeAsync(bids);
                }

                var allResults = await _unitOfWork.AuctionResults.GetAsync(r => r.AuctionId == auctionId);
                if (allResults.Any())
                {
                    await _unitOfWork.AuctionResults.DeleteRangeAsync(allResults);
                }

                // 5. Reset player registrations for this auction
                var registrations = await _unitOfWork.PlayerRegistrations.GetAsync(r => r.AuctionId == auctionId);
                foreach (var r in registrations)
                {
                    r.AuctionStatus = PlayerAuctionStatus.Queued;
                    await _unitOfWork.PlayerRegistrations.UpdateAsync(r);
                }

                // 6. Reset AuctionQueues back to Queued & Round 1
                var queues = await _unitOfWork.AuctionQueues.GetAsync(q => q.AuctionId == auctionId);
                if (queues.Any())
                {
                    foreach (var q in queues)
                    {
                        q.Status = PlayerAuctionStatus.Queued;
                        q.RoundNumber = 1;
                        await _unitOfWork.AuctionQueues.UpdateAsync(q);
                    }
                }

                // 7. Reset Auction record to Ready
                auction.Status = AuctionStatus.Ready;
                auction.CurrentPlayerId = null;
                auction.CurrentPlayer = null;
                auction.CurrentWinningTeamId = null;
                auction.CurrentWinningTeam = null;
                auction.CurrentBid = 0;
                auction.BidTimerSeconds = 0;
                auction.IsTimerPaused = true;
                auction.RemainingTimerSeconds = 0;

                await _unitOfWork.Auctions.UpdateAsync(auction);
                await _auditService.LogActionAsync("AUCTION_RESET", "Auction", "Auction", auctionId.ToString(), null, "Auction was reset to Ready state with restored queues and purses.");
            });

            await _broadcaster.BroadcastAuctionStatusChangedAsync(auctionId, AuctionStatus.Ready, "The auction has been reset to Ready.");
            var resetState = await GetLiveAuctionStateAsync(auctionId);
            if (resetState.Success && resetState.Data != null)
            {
                await _broadcaster.BroadcastPlayerChangedAsync(auctionId, resetState.Data);
            }
            return resetState;
        }

        public async Task<ApiResponse<LiveAuctionStateDto>> PauseAuctionAsync(int auctionId)
        {
            InvalidateAuctionCache(auctionId);
            var auction = await _unitOfWork.Auctions.GetByIdAsync(auctionId);
            if (auction == null)
            {
                return ApiResponse<LiveAuctionStateDto>.Fail("Auction not found.");
            }

            auction.Status = AuctionStatus.Paused;
            auction.IsTimerPaused = true;
            await _unitOfWork.Auctions.UpdateAsync(auction);
            await _unitOfWork.SaveChangesAsync();

            await _broadcaster.BroadcastAuctionStatusChangedAsync(auctionId, AuctionStatus.Paused, "The auction has been paused by the auctioneer.");
            return await GetLiveAuctionStateAsync(auctionId);
        }

        public async Task<ApiResponse<LiveAuctionStateDto>> ResumeAuctionAsync(int auctionId)
        {
            InvalidateAuctionCache(auctionId);
            var auction = await _unitOfWork.Auctions.GetByIdAsync(auctionId);
            if (auction == null)
            {
                return ApiResponse<LiveAuctionStateDto>.Fail("Auction not found.");
            }

            if (auction.Status == AuctionStatus.Draft || auction.Status == AuctionStatus.Ready)
            {
                auction.BidTimerSeconds = 0;
                auction.RemainingTimerSeconds = 0;
            }
            auction.Status = AuctionStatus.Live;
            auction.IsTimerPaused = auction.BidTimerSeconds == 0;
            await _unitOfWork.Auctions.UpdateAsync(auction);
            await _unitOfWork.SaveChangesAsync();

            await _broadcaster.BroadcastAuctionStatusChangedAsync(auctionId, AuctionStatus.Live, "The auction has resumed.");
            return await GetLiveAuctionStateAsync(auctionId);
        }

        public async Task<ApiResponse<LiveAuctionStateDto>> CompleteAuctionAsync(int auctionId)
        {
            InvalidateAuctionCache(auctionId);
            var auction = await _unitOfWork.Auctions.GetByIdAsync(auctionId);
            if (auction == null)
            {
                return ApiResponse<LiveAuctionStateDto>.Fail("Auction not found.");
            }

            auction.Status = AuctionStatus.Completed;
            auction.CurrentPlayerId = null;
            auction.CurrentPlayer = null;
            auction.CurrentWinningTeamId = null;
            auction.CurrentWinningTeam = null;
            auction.IsTimerPaused = true;

            await _unitOfWork.Auctions.UpdateAsync(auction);
            await _unitOfWork.SaveChangesAsync();

            await _broadcaster.BroadcastAuctionStatusChangedAsync(auctionId, AuctionStatus.Completed, "The auction has officially concluded!");
            return await GetLiveAuctionStateAsync(auctionId);
        }

        public async Task<ApiResponse<LiveAuctionStateDto>> NextPlayerAsync(int auctionId, int? specificPlayerId = null)
        {
            InvalidateAuctionCache(auctionId);
            var auction = (await _unitOfWork.Auctions.GetAsync(
                a => a.Id == auctionId,
                includes: new List<System.Linq.Expressions.Expression<Func<Auction, object>>> { a => a.Rule! }
            )).FirstOrDefault();

            if (auction == null)
            {
                return ApiResponse<LiveAuctionStateDto>.Fail("Auction not found.");
            }

            AuctionQueue? targetQueueItem = null;
            PlayerRegistration? reg = null;

            if (specificPlayerId.HasValue)
            {
                var targetPlayer = (await _unitOfWork.Players.GetAsync(p => p.Id == specificPlayerId.Value)).FirstOrDefault();
                if (targetPlayer == null)
                {
                    return ApiResponse<LiveAuctionStateDto>.Fail("Player not found.");
                }

                // Check or create registration
                reg = (await _unitOfWork.PlayerRegistrations.GetAsync(
                    r => r.AuctionId == auctionId && r.PlayerId == specificPlayerId.Value
                )).FirstOrDefault();

                if (reg != null && reg.AuctionStatus == PlayerAuctionStatus.Sold)
                {
                    return ApiResponse<LiveAuctionStateDto>.Fail($"{targetPlayer.DisplayName} has already been SOLD in this auction and cannot be spotlighted again.");
                }

                var alreadyInSquad = await _unitOfWork.TeamSquads.AnyAsync(s => s.SeasonId == auction.SeasonId && s.PlayerId == specificPlayerId.Value);
                if (alreadyInSquad)
                {
                    return ApiResponse<LiveAuctionStateDto>.Fail($"{targetPlayer.DisplayName} is already signed to a franchise squad in this season.");
                }

                if (reg == null)
                {
                    var defaultCategory = (await _unitOfWork.PlayerCategories.GetAllAsync()).FirstOrDefault();
                    var catId = defaultCategory?.Id ?? 1;
                    var basePrice = defaultCategory?.DefaultBasePrice ?? 5000000m;
                    reg = new PlayerRegistration
                    {
                        AuctionId = auctionId,
                        PlayerId = specificPlayerId.Value,
                        CategoryId = catId,
                        BasePrice = basePrice,
                        RegistrationStatus = RegistrationStatus.Approved,
                        AuctionStatus = PlayerAuctionStatus.InAuction,
                        SetNumber = 1
                    };
                    await _unitOfWork.PlayerRegistrations.AddAsync(reg);
                    await _unitOfWork.SaveChangesAsync();
                }
                else
                {
                    reg.RegistrationStatus = RegistrationStatus.Approved;
                    reg.AuctionStatus = PlayerAuctionStatus.InAuction;
                    await _unitOfWork.PlayerRegistrations.UpdateAsync(reg);
                }

                targetQueueItem = (await _unitOfWork.AuctionQueues.GetAsync(
                    q => q.AuctionId == auctionId && q.PlayerId == specificPlayerId.Value
                )).FirstOrDefault();

                if (targetQueueItem == null)
                {
                    var count = await _unitOfWork.AuctionQueues.CountAsync(q => q.AuctionId == auctionId);
                    targetQueueItem = new AuctionQueue
                    {
                        AuctionId = auctionId,
                        PlayerId = specificPlayerId.Value,
                        SetNumber = reg.SetNumber,
                        OrderIndex = count + 1,
                        Status = PlayerAuctionStatus.InAuction,
                        RoundNumber = 1
                    };
                    await _unitOfWork.AuctionQueues.AddAsync(targetQueueItem);
                }
                else
                {
                    targetQueueItem.Status = PlayerAuctionStatus.InAuction;
                    await _unitOfWork.AuctionQueues.UpdateAsync(targetQueueItem);
                }
            }
            else
            {
                // Next in queue
                while (true)
                {
                    targetQueueItem = (await _unitOfWork.AuctionQueues.GetAsync(
                        q => q.AuctionId == auctionId && q.Status == PlayerAuctionStatus.Queued,
                        orderBy: q => q.OrderBy(item => item.SetNumber).ThenBy(item => item.OrderIndex)
                    )).FirstOrDefault();

                    if (targetQueueItem == null)
                    {
                        var hasAnyQueue = await _unitOfWork.AuctionQueues.AnyAsync(q => q.AuctionId == auctionId);
                        if (hasAnyQueue)
                        {
                            // Check if there are any unsold players that can be re-queued for Round 2
                            var unsoldPlayers = (await _unitOfWork.AuctionQueues.GetAsync(
                                q => q.AuctionId == auctionId && q.Status == PlayerAuctionStatus.Unsold
                            )).ToList();

                            if (unsoldPlayers.Any())
                            {
                                foreach (var u in unsoldPlayers)
                                {
                                    u.Status = PlayerAuctionStatus.Queued;
                                    u.RoundNumber = (u.RoundNumber > 0 ? u.RoundNumber : 1) + 1;
                                    await _unitOfWork.AuctionQueues.UpdateAsync(u);
                                }
                                await _unitOfWork.SaveChangesAsync();
                                continue; // Try finding next player again in Round 2!
                            }
                        }

                        // DO NOT AUTO-CONCLUDE! Clear current player spotlight, stay in Live standby mode so auctioneer maintains control
                        auction.CurrentPlayerId = null;
                        auction.CurrentPlayer = null;
                        auction.CurrentWinningTeamId = null;
                        auction.CurrentWinningTeam = null;
                        auction.CurrentBid = 0;
                        auction.IsTimerPaused = true;
                        auction.RemainingTimerSeconds = 0;
                        await _unitOfWork.Auctions.UpdateAsync(auction);
                        await _unitOfWork.SaveChangesAsync();

                        var emptyState = await GetLiveAuctionStateAsync(auctionId);
                        if (emptyState.Success && emptyState.Data != null)
                        {
                            await _broadcaster.BroadcastPlayerChangedAsync(auctionId, emptyState.Data);
                        }
                        return emptyState;
                    }

                    // Validate player exists
                    var targetPlayer = await _unitOfWork.Players.GetByIdAsync(targetQueueItem.PlayerId);
                    if (targetPlayer == null)
                    {
                        targetQueueItem.Status = PlayerAuctionStatus.Skipped;
                        await _unitOfWork.AuctionQueues.UpdateAsync(targetQueueItem);
                        await _unitOfWork.SaveChangesAsync();
                        continue;
                    }

                    // CRITICAL CHECK: Ensure player is not already signed to ANY squad in this season
                    var alreadyInSquad = await _unitOfWork.TeamSquads.AnyAsync(s => s.SeasonId == auction.SeasonId && s.PlayerId == targetQueueItem.PlayerId);
                    if (alreadyInSquad)
                    {
                        // Player was already signed to a squad (e.g. direct addition or prior sale) - skip and mark Sold
                        targetQueueItem.Status = PlayerAuctionStatus.Sold;
                        await _unitOfWork.AuctionQueues.UpdateAsync(targetQueueItem);
                        await _unitOfWork.SaveChangesAsync();
                        continue;
                    }

                    // Fetch Registration for base price
                    reg = (await _unitOfWork.PlayerRegistrations.GetAsync(
                        r => r.AuctionId == auctionId && r.PlayerId == targetQueueItem.PlayerId
                    )).FirstOrDefault();

                    // If registration is missing, auto-create it gracefully to prevent "Player registration not found"
                    if (reg == null)
                    {
                        var defaultCategory = (await _unitOfWork.PlayerCategories.GetAllAsync()).FirstOrDefault();
                        var catId = defaultCategory?.Id ?? 1;
                        var basePrice = defaultCategory?.DefaultBasePrice ?? 5000000m;
                        reg = new PlayerRegistration
                        {
                            AuctionId = auctionId,
                            PlayerId = targetQueueItem.PlayerId,
                            CategoryId = catId,
                            BasePrice = basePrice,
                            RegistrationStatus = RegistrationStatus.Approved,
                            AuctionStatus = PlayerAuctionStatus.InAuction,
                            SetNumber = targetQueueItem.SetNumber
                        };
                        await _unitOfWork.PlayerRegistrations.AddAsync(reg);
                        await _unitOfWork.SaveChangesAsync();
                    }
                    else if (reg.AuctionStatus == PlayerAuctionStatus.Sold)
                    {
                        targetQueueItem.Status = PlayerAuctionStatus.Sold;
                        await _unitOfWork.AuctionQueues.UpdateAsync(targetQueueItem);
                        await _unitOfWork.SaveChangesAsync();
                        continue;
                    }

                    break;
                }

                // Update registration and queue status
                reg.AuctionStatus = PlayerAuctionStatus.InAuction;
                targetQueueItem.Status = PlayerAuctionStatus.InAuction;

                await _unitOfWork.PlayerRegistrations.UpdateAsync(reg);
                await _unitOfWork.AuctionQueues.UpdateAsync(targetQueueItem);
            }

            // Update Auction Spotlight
            auction.CurrentPlayerId = targetQueueItem.PlayerId;
            auction.CurrentPlayer = null;
            auction.CurrentBid = reg.BasePrice;
            auction.CurrentWinningTeamId = null;
            auction.CurrentWinningTeam = null;
            auction.RemainingTimerSeconds = auction.BidTimerSeconds == 0 ? 0 : (auction.BidTimerSeconds > 0 ? auction.BidTimerSeconds : (auction.Rule?.DefaultBidTimerSeconds ?? 20));
            auction.IsTimerPaused = auction.BidTimerSeconds == 0;

            await _unitOfWork.Auctions.UpdateAsync(auction);
            await _unitOfWork.SaveChangesAsync();

            var stateResponse = await GetLiveAuctionStateAsync(auctionId);
            if (stateResponse.Success && stateResponse.Data != null)
            {
                await _broadcaster.BroadcastPlayerChangedAsync(auctionId, stateResponse.Data);
            }

            return stateResponse;
        }

        public async Task<ApiResponse<LiveAuctionStateDto>> OpenBiddingAsync(int auctionId)
        {
            var auction = await _unitOfWork.Auctions.GetByIdAsync(auctionId);
            if (auction == null || !auction.CurrentPlayerId.HasValue)
            {
                return ApiResponse<LiveAuctionStateDto>.Fail("No spotlight player currently selected.");
            }

            auction.IsTimerPaused = false;
            await _unitOfWork.Auctions.UpdateAsync(auction);
            await _unitOfWork.SaveChangesAsync();

            return await GetLiveAuctionStateAsync(auctionId);
        }

        public async Task<ApiResponse<AuctionResultDto>> MarkSoldAsync(int auctionId)
        {
            var auction = await _unitOfWork.Auctions.GetByIdAsync(auctionId);

            if (auction == null || !auction.CurrentPlayerId.HasValue)
            {
                return ApiResponse<AuctionResultDto>.Fail("No player is currently on the auction floor.");
            }

            if (!auction.CurrentWinningTeamId.HasValue)
            {
                return ApiResponse<AuctionResultDto>.Fail("Cannot mark SOLD without any active winning bids. Use UNSOLD if no bids were received.");
            }

            var playerId = auction.CurrentPlayerId.Value;
            var winningTeamId = auction.CurrentWinningTeamId.Value;
            var finalPrice = auction.CurrentBid;

            var reg = (await _unitOfWork.PlayerRegistrations.GetAsync(
                r => r.AuctionId == auctionId && r.PlayerId == playerId
            )).FirstOrDefault();

            var team = await _unitOfWork.Teams.GetByIdAsync(winningTeamId);
            var player = await _unitOfWork.Players.GetByIdAsync(playerId);

            if (team == null || player == null || reg == null)
            {
                return ApiResponse<AuctionResultDto>.Fail("Required entity data missing for completing purchase.");
            }

            // CRITICAL CHECK: "je player alredy done for any teame and franchice for per season and tournament not select for secound time"
            var alreadyInSquad = await _unitOfWork.TeamSquads.AnyAsync(s => s.SeasonId == auction.SeasonId && s.PlayerId == playerId);
            if (alreadyInSquad)
            {
                return ApiResponse<AuctionResultDto>.Fail($"Player '{player.DisplayName}' has already been signed/sold to a team in this season/tournament and cannot be assigned a second time.");
            }

            // ATOMIC TRANSACTION FOR PLAYER SOLD
            AuctionResult result = null!;
            try
            {
                await _unitOfWork.ExecuteTransactionAsync(async () =>
                {
                    // 1. Create Auction Result
                    result = new AuctionResult
                    {
                        AuctionId = auctionId,
                        PlayerId = playerId,
                        WinningTeamId = winningTeamId,
                        FinalPrice = finalPrice,
                        BasePrice = reg.BasePrice,
                        ResultType = AuctionResultType.Sold,
                        SoldAt = DateTime.UtcNow,
                        AuctioneerId = _currentUserService.UserId
                    };
                    await _unitOfWork.AuctionResults.AddAsync(result);

                    // 2. Deduct Team Purse
                    var balanceBefore = team.CurrentPurse;
                    team.CurrentPurse -= finalPrice;
                    var balanceAfter = team.CurrentPurse;
                    await _unitOfWork.Teams.UpdateAsync(team);

                    // 3. Create Team Purse Transaction
                    var purseTx = new TeamPurseTransaction
                    {
                        TeamId = winningTeamId,
                        AuctionId = auctionId,
                        PlayerId = playerId,
                        TransactionType = TransactionType.PlayerPurchase,
                        Amount = finalPrice,
                        BalanceBefore = balanceBefore,
                        BalanceAfter = balanceAfter,
                        Description = $"Purchased {player.DisplayName} for ₹{(finalPrice / 10000000m):F2} Cr"
                    };
                    await _unitOfWork.TeamPurseTransactions.AddAsync(purseTx);

                    // 4. Add Player to Team Squad
                    var squadMember = new TeamSquad
                    {
                        TeamId = winningTeamId,
                        SeasonId = auction.SeasonId,
                        PlayerId = playerId,
                        AuctionId = auctionId,
                        BoughtPrice = finalPrice,
                        IsRetained = false,
                        JoinedAt = DateTime.UtcNow
                    };
                    await _unitOfWork.TeamSquads.AddAsync(squadMember);

                    // 5. Update Player Registration & Queue Status
                    reg.AuctionStatus = PlayerAuctionStatus.Sold;
                    await _unitOfWork.PlayerRegistrations.UpdateAsync(reg);

                    var queueItems = await _unitOfWork.AuctionQueues.GetAsync(q => q.AuctionId == auctionId && q.PlayerId == playerId);
                    foreach (var qi in queueItems)
                    {
                        qi.Status = PlayerAuctionStatus.Sold;
                        await _unitOfWork.AuctionQueues.UpdateAsync(qi);
                    }

                    // 6. Reset Auction Spotlight
                    auction.CurrentPlayerId = null;
                    auction.CurrentPlayer = null;
                    auction.CurrentWinningTeamId = null;
                    auction.CurrentWinningTeam = null;
                    auction.CurrentBid = 0;
                    await _unitOfWork.Auctions.UpdateAsync(auction);

                    // 7. Audit Log
                    await _auditService.LogActionAsync("PLAYER_SOLD", "Auction", "Player", playerId.ToString(), null, $"{player.DisplayName} sold to {team.TeamName} for ₹{(finalPrice / 10000000m):F2} Cr");
                });

                var resultDto = _mapper.Map<AuctionResultDto>(result);
                resultDto.PlayerName = player.DisplayName;
                resultDto.PlayerImage = player.ProfileImage;
                resultDto.PlayerType = player.PlayerType;
                resultDto.Country = player.Country;
                resultDto.IsOverseas = player.IsOverseas;
                resultDto.WinningTeamName = team.TeamName;
                resultDto.WinningTeamLogo = team.Logo;

                // SignalR Broadcasts
                await _broadcaster.BroadcastPlayerSoldAsync(auctionId, resultDto);
                await _broadcaster.BroadcastPurseUpdatedAsync(team.Id, _mapper.Map<TeamDto>(team));

                // Send winning team notification
                await _notificationService.CreateNotificationAsync(
                    userId: null,
                    teamId: winningTeamId,
                    title: "🎉 Congratulations! Player Purchased",
                    message: $"Your franchise has successfully acquired {player.DisplayName} for ₹{(finalPrice / 10000000m):F2} Cr.",
                    type: NotificationType.PlayerSold,
                    referenceId: player.Id.ToString()
                );

                return ApiResponse<AuctionResultDto>.Ok(resultDto, $"{player.DisplayName} sold to {team.TeamName} for ₹{(finalPrice / 10000000m):F2} Cr!");
            }
            catch (Exception ex)
            {
                return ApiResponse<AuctionResultDto>.Fail($"Transaction failed while processing sold workflow: {ex.Message}");
            }
        }

        public async Task<ApiResponse<AuctionResultDto>> MarkUnsoldAsync(int auctionId)
        {
            var auction = await _unitOfWork.Auctions.GetByIdAsync(auctionId);

            if (auction == null || !auction.CurrentPlayerId.HasValue)
            {
                return ApiResponse<AuctionResultDto>.Fail("No player is currently on the auction floor.");
            }

            var playerId = auction.CurrentPlayerId.Value;
            var reg = (await _unitOfWork.PlayerRegistrations.GetAsync(
                r => r.AuctionId == auctionId && r.PlayerId == playerId
            )).FirstOrDefault();
            var player = await _unitOfWork.Players.GetByIdAsync(playerId);

            if (reg == null || player == null)
            {
                return ApiResponse<AuctionResultDto>.Fail("Player details not found.");
            }

            // Create Unsold Auction Result
            var result = new AuctionResult
            {
                AuctionId = auctionId,
                PlayerId = playerId,
                WinningTeamId = null,
                FinalPrice = 0,
                BasePrice = reg.BasePrice,
                ResultType = AuctionResultType.Unsold,
                SoldAt = DateTime.UtcNow,
                AuctioneerId = _currentUserService.UserId
            };
            await _unitOfWork.AuctionResults.AddAsync(result);

            // Update Status
            reg.AuctionStatus = PlayerAuctionStatus.Unsold;
            await _unitOfWork.PlayerRegistrations.UpdateAsync(reg);

            var queueItems = await _unitOfWork.AuctionQueues.GetAsync(q => q.AuctionId == auctionId && q.PlayerId == playerId);
            foreach (var qi in queueItems)
            {
                qi.Status = PlayerAuctionStatus.Unsold;
                await _unitOfWork.AuctionQueues.UpdateAsync(qi);
            }

            // Reset Spotlight
            auction.CurrentPlayerId = null;
            auction.CurrentPlayer = null;
            auction.CurrentWinningTeamId = null;
            auction.CurrentWinningTeam = null;
            auction.CurrentBid = 0;
            await _unitOfWork.Auctions.UpdateAsync(auction);
            await _unitOfWork.SaveChangesAsync();

            await _auditService.LogActionAsync("PLAYER_UNSOLD", "Auction", "Player", playerId.ToString(), null, $"{player.DisplayName} went UNSOLD at base price ₹{(reg.BasePrice / 10000000m):F2} Cr");

            var resultDto = _mapper.Map<AuctionResultDto>(result);
            resultDto.PlayerName = player.DisplayName;
            resultDto.PlayerImage = player.ProfileImage;
            resultDto.PlayerType = player.PlayerType;
            resultDto.Country = player.Country;
            resultDto.IsOverseas = player.IsOverseas;

            await _broadcaster.BroadcastPlayerUnsoldAsync(auctionId, resultDto);

            return ApiResponse<AuctionResultDto>.Ok(resultDto, $"{player.DisplayName} marked UNSOLD.");
        }

        public async Task<ApiResponse<LiveAuctionStateDto>> HandleTimeoutAsync(int auctionId, int? playerId = null)
        {
            var auction = await _unitOfWork.Auctions.GetByIdAsync(auctionId);
            if (auction == null || auction.Status != AuctionStatus.Live || !auction.CurrentPlayerId.HasValue)
            {
                return await GetLiveAuctionStateAsync(auctionId);
            }

            // Guard against race conditions if player already transitioned
            if (playerId.HasValue && auction.CurrentPlayerId.Value != playerId.Value)
            {
                return await GetLiveAuctionStateAsync(auctionId);
            }

            if (auction.CurrentWinningTeamId.HasValue)
            {
                // Active bid exists => Automatically hammer down SOLD and bring next player
                var soldRes = await MarkSoldAsync(auctionId);
                if (soldRes.Success)
                {
                    return await NextPlayerAsync(auctionId);
                }
            }
            else
            {
                // No bids placed => Automatically mark UNSOLD and bring next player in queue
                var unsoldRes = await MarkUnsoldAsync(auctionId);
                if (unsoldRes.Success)
                {
                    return await NextPlayerAsync(auctionId);
                }
            }

            return await GetLiveAuctionStateAsync(auctionId);
        }

        public async Task<ApiResponse<LiveAuctionStateDto>> SkipPlayerAsync(int auctionId)
        {
            var auction = await _unitOfWork.Auctions.GetByIdAsync(auctionId);
            if (auction == null || !auction.CurrentPlayerId.HasValue)
            {
                return ApiResponse<LiveAuctionStateDto>.Fail("No player currently in auction to skip.");
            }

            var playerId = auction.CurrentPlayerId.Value;
            var reg = (await _unitOfWork.PlayerRegistrations.GetAsync(r => r.AuctionId == auctionId && r.PlayerId == playerId)).FirstOrDefault();
            if (reg != null)
            {
                reg.AuctionStatus = PlayerAuctionStatus.Skipped;
                await _unitOfWork.PlayerRegistrations.UpdateAsync(reg);
            }

            var queueItems = await _unitOfWork.AuctionQueues.GetAsync(q => q.AuctionId == auctionId && q.PlayerId == playerId);
            foreach (var qi in queueItems)
            {
                qi.Status = PlayerAuctionStatus.Skipped;
                await _unitOfWork.AuctionQueues.UpdateAsync(qi);
            }

            auction.CurrentPlayerId = null;
            auction.CurrentPlayer = null;
            auction.CurrentWinningTeamId = null;
            auction.CurrentWinningTeam = null;
            auction.CurrentBid = 0;
            await _unitOfWork.Auctions.UpdateAsync(auction);
            await _unitOfWork.SaveChangesAsync();

            return await NextPlayerAsync(auctionId);
        }

        public async Task<ApiResponse<LiveAuctionStateDto>> ReAuctionPlayerAsync(int auctionId, int playerId, decimal? newBasePrice = null)
        {
            var reg = (await _unitOfWork.PlayerRegistrations.GetAsync(
                r => r.AuctionId == auctionId && r.PlayerId == playerId
            )).FirstOrDefault();

            if (reg == null)
            {
                var defaultCategory = (await _unitOfWork.PlayerCategories.GetAllAsync()).FirstOrDefault();
                var catId = defaultCategory?.Id ?? 1;
                var basePrice = defaultCategory?.DefaultBasePrice ?? 5000000m;
                reg = new PlayerRegistration
                {
                    AuctionId = auctionId,
                    PlayerId = playerId,
                    CategoryId = catId,
                    BasePrice = basePrice,
                    RegistrationStatus = RegistrationStatus.Approved,
                    AuctionStatus = PlayerAuctionStatus.Queued,
                    SetNumber = 99
                };
                await _unitOfWork.PlayerRegistrations.AddAsync(reg);
                await _unitOfWork.SaveChangesAsync();
            }

            if (newBasePrice.HasValue && newBasePrice.Value > 0)
            {
                reg.BasePrice = newBasePrice.Value;
            }

            reg.AuctionStatus = PlayerAuctionStatus.Queued;
            await _unitOfWork.PlayerRegistrations.UpdateAsync(reg);

            var queueItem = (await _unitOfWork.AuctionQueues.GetAsync(
                q => q.AuctionId == auctionId && q.PlayerId == playerId
            )).FirstOrDefault();

            if (queueItem != null)
            {
                queueItem.Status = PlayerAuctionStatus.Queued;
                queueItem.RoundNumber += 1;
                var maxOrder = await _unitOfWork.AuctionQueues.CountAsync(q => q.AuctionId == auctionId);
                queueItem.OrderIndex = maxOrder + 1;
                await _unitOfWork.AuctionQueues.UpdateAsync(queueItem);
            }
            else
            {
                await _unitOfWork.AuctionQueues.AddAsync(new AuctionQueue
                {
                    AuctionId = auctionId,
                    PlayerId = playerId,
                    SetNumber = 99, // Re-auction round
                    OrderIndex = 1,
                    Status = PlayerAuctionStatus.Queued,
                    RoundNumber = 2
                });
            }

            await _unitOfWork.SaveChangesAsync();
            await _auditService.LogActionAsync("PLAYER_REAUCTION_QUEUED", "Auction", "Player", playerId.ToString(), null, $"Player added to Re-Auction Queue");

            return await GetLiveAuctionStateAsync(auctionId);
        }

        public async Task<ApiResponse> UpdateTimerAsync(int auctionId, int secondsRemaining, bool isPaused, bool? isDisabled = null)
        {
            InvalidateAuctionCache(auctionId);
            var auction = await _unitOfWork.Auctions.GetByIdAsync(auctionId);
            if (auction != null)
            {
                bool disabledVal = isDisabled ?? false;
                auction.BidTimerSeconds = disabledVal ? 0 : (secondsRemaining > 0 ? secondsRemaining : (auction.BidTimerSeconds > 0 ? auction.BidTimerSeconds : 20));
                auction.RemainingTimerSeconds = auction.BidTimerSeconds;
                auction.IsTimerPaused = isPaused;
                await _unitOfWork.Auctions.UpdateAsync(auction);
                await _unitOfWork.SaveChangesAsync();
                await _broadcaster.BroadcastTimerTickAsync(auctionId, auction.RemainingTimerSeconds, isPaused, disabledVal);
            }
            return ApiResponse.Ok();
        }

        public async Task<ApiResponse<List<AuctionResultDto>>> GetAuctionResultsAsync(int auctionId)
        {
            var results = await _unitOfWork.AuctionResults.GetAsync(
                r => r.AuctionId == auctionId,
                orderBy: q => q.OrderByDescending(r => r.SoldAt),
                includes: new List<System.Linq.Expressions.Expression<Func<AuctionResult, object>>>
                {
                    r => r.Player,
                    r => r.WinningTeam!
                }
            );

            return ApiResponse<List<AuctionResultDto>>.Ok(_mapper.Map<List<AuctionResultDto>>(results));
        }

        // Helper Methods
        private static decimal CalculateNextBid(decimal currentBid, decimal basePrice, bool hasActiveBid, AuctionRule? rule)
        {
            if (!hasActiveBid)
            {
                return basePrice;
            }

            decimal increment = CalculateIncrement(currentBid, rule);
            return currentBid + increment;
        }

        private static decimal CalculateIncrement(decimal currentBid, AuctionRule? rule)
        {
            if (rule?.BidIncrementRules != null && rule.BidIncrementRules.Any())
            {
                var match = rule.BidIncrementRules.FirstOrDefault(ir => currentBid >= ir.MinPrice && currentBid < ir.MaxPrice);
                if (match != null)
                {
                    return match.IncrementAmount;
                }
                var highest = rule.BidIncrementRules.OrderByDescending(ir => ir.MinPrice).FirstOrDefault();
                if (highest != null && currentBid >= highest.MinPrice)
                {
                    return highest.IncrementAmount;
                }
            }

            // Fallback progressive increments accommodating grassroots & premier auctions
            if (currentBid < 5000) return 500;              // < ₹5,000 => +₹500 (e.g. ₹1,000 -> ₹1,500)
            if (currentBid < 25000) return 1000;            // ₹5k - ₹25k => +₹1,000 (e.g. ₹11k -> ₹12k)
            if (currentBid < 50000) return 2500;            // ₹25k - ₹50k => +₹2,500
            if (currentBid < 100000) return 5000;           // ₹50k - ₹1 Lakh => +₹5,000
            if (currentBid < 500000) return 10000;          // ₹1 Lakh - ₹5 Lakh => +₹10,000
            if (currentBid < 2000000) return 25000;         // ₹5 Lakh - ₹20 Lakh => +₹25,000
            if (currentBid < 5000000) return 50000;         // ₹20 Lakh - ₹50 Lakh => +₹50,000
            if (currentBid < 10000000) return 100000;       // ₹50 Lakh - ₹1 Cr => +₹1 Lakh
            if (currentBid < 50000000) return 500000;       // ₹1 Cr - ₹5 Cr => +₹5 Lakh
            return 1000000;                                 // ₹5 Cr+ => +₹10 Lakh
        }

        private static List<decimal> GenerateQuickBidOptions(decimal nextMinBid, AuctionRule? rule)
        {
            var options = new List<decimal> { nextMinBid };
            decimal current = nextMinBid;
            for (int i = 0; i < 3; i++)
            {
                decimal inc = CalculateIncrement(current, rule);
                current += inc;
                options.Add(current);
            }
            return options.Distinct().ToList();
        }
    }
}
