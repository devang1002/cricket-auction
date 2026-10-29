using System;
using System.Collections.Generic;
using System.Linq;
using System.Net.Http;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;
using AutoMapper;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using CricketAuction.Application.Common;
using CricketAuction.Application.DTOs.SeasonAndAuction;
using CricketAuction.Application.Interfaces.Repositories;
using CricketAuction.Application.Interfaces.Services;
using CricketAuction.Domain.Entities;
using CricketAuction.Domain.Enums;

namespace CricketAuction.Infrastructure.Services
{
    public class SeasonService : ISeasonService
    {
        private readonly IUnitOfWork _unitOfWork;
        private readonly IMapper _mapper;
        private readonly IAuditService _auditService;
        private readonly Microsoft.Extensions.Caching.Memory.IMemoryCache? _cache;

        public SeasonService(IUnitOfWork unitOfWork, IMapper mapper, IAuditService auditService, Microsoft.Extensions.Caching.Memory.IMemoryCache? cache = null)
        {
            _unitOfWork = unitOfWork;
            _mapper = mapper;
            _auditService = auditService;
            _cache = cache;
        }

        public async Task<ApiResponse<PagedResponse<SeasonDto>>> GetSeasonsAsync(PaginationParams pagination)
        {
            string cacheKey = $"auction_seasons_{pagination.PageNumber}_{pagination.PageSize}_{pagination.SearchTerm}";
            if (_cache != null && _cache.TryGetValue(cacheKey, out ApiResponse<PagedResponse<SeasonDto>>? cachedRes) && cachedRes != null)
            {
                return cachedRes;
            }

            var paged = string.IsNullOrWhiteSpace(pagination.SearchTerm)
                ? await _unitOfWork.Seasons.GetPagedAsync(
                    pagination,
                    predicate: s => !s.IsDeleted,
                    orderBy: q => q.OrderByDescending(s => s.StartDate)
                  )
                : await _unitOfWork.Seasons.GetPagedAsync(
                    pagination,
                    predicate: s => !s.IsDeleted && (s.Name.Contains(pagination.SearchTerm.Trim()) || s.Code.Contains(pagination.SearchTerm.Trim())),
                    orderBy: q => q.OrderByDescending(s => s.StartDate)
                  );

            var seasonIds = paged.Items.Select(s => s.Id).ToList();
            var teams = await _unitOfWork.Teams.GetAsync(t => !t.IsDeleted && seasonIds.Contains(t.SeasonId));
            var auctions = await _unitOfWork.Auctions.GetAsync(a => !a.IsDeleted && seasonIds.Contains(a.SeasonId));

            var teamCountMap = teams.GroupBy(t => t.SeasonId).ToDictionary(g => g.Key, g => g.Count());
            var auctionCountMap = auctions.GroupBy(a => a.SeasonId).ToDictionary(g => g.Key, g => g.Count());

            var dtos = _mapper.Map<List<SeasonDto>>(paged.Items);
            foreach (var dto in dtos)
            {
                dto.TeamsCount = teamCountMap.TryGetValue(dto.Id, out int tc) ? tc : 0;
                dto.AuctionsCount = auctionCountMap.TryGetValue(dto.Id, out int ac) ? ac : 0;
            }

            var response = ApiResponse<PagedResponse<SeasonDto>>.Ok(new PagedResponse<SeasonDto>(dtos, paged.TotalRecords, pagination.PageNumber, pagination.PageSize));
            _cache?.Set(cacheKey, response, TimeSpan.FromSeconds(30));
            return response;
        }

        public async Task<ApiResponse<SeasonDto>> GetSeasonByIdAsync(int id)
        {
            var seasons = await _unitOfWork.Seasons.GetAsync(
                s => s.Id == id && !s.IsDeleted,
                includes: new List<System.Linq.Expressions.Expression<Func<Season, object>>>
                {
                    s => s.Teams,
                    s => s.Auctions
                }
            );
            var season = seasons.FirstOrDefault();

            if (season == null)
            {
                return ApiResponse<SeasonDto>.Fail("Season not found.");
            }

            return ApiResponse<SeasonDto>.Ok(_mapper.Map<SeasonDto>(season));
        }

        public async Task<ApiResponse<SeasonDto>> CreateSeasonAsync(CreateSeasonDto request)
        {
            var codeExists = await _unitOfWork.Seasons.AnyAsync(s => s.Code == request.Code);
            if (codeExists)
            {
                return ApiResponse<SeasonDto>.Fail("Season code already exists.");
            }

            var season = _mapper.Map<Season>(request);
            if (!string.IsNullOrEmpty(request.CreatedBy))
            {
                season.CreatedBy = request.CreatedBy;
            }
            await _unitOfWork.Seasons.AddAsync(season);
            await _unitOfWork.SaveChangesAsync();

            // Auto-create a linked auction and default rule for this season so registration and bidding are ready immediately
            var auction = new Auction
            {
                SeasonId = season.Id,
                Name = $"{season.Name} Auction",
                AuctionType = AuctionType.MegaAuction,
                StartDate = season.StartDate,
                Status = AuctionStatus.RegistrationOpen
            };
            await _unitOfWork.Auctions.AddAsync(auction);
            await _unitOfWork.SaveChangesAsync();

            var rule = new AuctionRule
            {
                AuctionId = auction.Id,
                DefaultTeamPurse = season.FranchiseDefaultPurse ?? 1000000000,
                MaxTeamPurse = season.FranchiseDefaultPurse ?? 1000000000,
                MinSquadSize = 15,
                MaxSquadSize = 25,
                MaxOverseasPlayers = 8,
                MinDomesticPlayers = 7,
                DefaultBidTimerSeconds = 20,
                LowPurseThreshold = 50000000
            };
            await _unitOfWork.AuctionRules.AddAsync(rule);
            await _unitOfWork.SaveChangesAsync();

            await _auditService.LogActionAsync("SEASON_CREATED", "Seasons", "Season", season.Id.ToString(), null, $"Season '{season.Name}' created");

            return ApiResponse<SeasonDto>.Ok(_mapper.Map<SeasonDto>(season), "Season created successfully.");
        }

        public async Task<ApiResponse<SeasonDto>> UpdateSeasonAsync(int id, UpdateSeasonDto request)
        {
            var season = await _unitOfWork.Seasons.GetByIdAsync(id);
            if (season == null)
            {
                return ApiResponse<SeasonDto>.Fail("Season not found.");
            }

            season.Name = request.Name;
            season.Code = request.Code;
            season.Description = request.Description;
            season.StartDate = request.StartDate;
            season.EndDate = request.EndDate;
            season.RegistrationStartDate = request.RegistrationStartDate;
            season.RegistrationEndDate = request.RegistrationEndDate;
            season.FranchiseRegistrationFee = request.FranchiseRegistrationFee;
            season.FranchiseDefaultPurse = request.FranchiseDefaultPurse > 0 ? request.FranchiseDefaultPurse : 1000000000;
            season.Status = request.Status;

            await _unitOfWork.Seasons.UpdateAsync(season);
            await _unitOfWork.SaveChangesAsync();

            await _auditService.LogActionAsync("SEASON_UPDATED", "Seasons", "Season", season.Id.ToString(), null, $"Season '{season.Name}' updated");

            return ApiResponse<SeasonDto>.Ok(_mapper.Map<SeasonDto>(season), "Season updated successfully.");
        }

        public async Task<ApiResponse> DeleteSeasonAsync(int id)
        {
            var season = await _unitOfWork.Seasons.GetByIdAsync(id);
            if (season == null)
            {
                return ApiResponse.Fail("Season not found.");
            }

            season.IsDeleted = true;
            await _unitOfWork.Seasons.UpdateAsync(season);

            // Cascade delete child auctions
            var childAuctions = await _unitOfWork.Auctions.GetAsync(a => a.SeasonId == id && !a.IsDeleted);
            foreach (var a in childAuctions)
            {
                a.IsDeleted = true;
                await _unitOfWork.Auctions.UpdateAsync(a);
            }

            await _unitOfWork.SaveChangesAsync();

            await _auditService.LogActionAsync("SEASON_DELETED", "Seasons", "Season", season.Id.ToString(), null, $"Season '{season.Name}' deleted");

            return ApiResponse.Ok("Season deleted successfully.");
        }
    }

    public class AuctionService : IAuctionService
    {
        private readonly IUnitOfWork _unitOfWork;
        private readonly IMapper _mapper;
        private readonly IAuditService _auditService;
        private readonly IAuctionBroadcaster _broadcaster;

        public AuctionService(
            IUnitOfWork unitOfWork,
            IMapper mapper,
            IAuditService auditService,
            IAuctionBroadcaster broadcaster)
        {
            _unitOfWork = unitOfWork;
            _mapper = mapper;
            _auditService = auditService;
            _broadcaster = broadcaster;
        }

        public async Task<ApiResponse<PagedResponse<AuctionDto>>> GetAuctionsAsync(PaginationParams pagination, int? seasonId = null)
        {
            var paged = await _unitOfWork.Auctions.GetPagedAsync(
                pagination,
                predicate: a => !a.IsDeleted &&
                                (a.Season == null || !a.Season.IsDeleted) &&
                                (!seasonId.HasValue || a.SeasonId == seasonId.Value) &&
                                (string.IsNullOrEmpty(pagination.SearchTerm) || a.Name.Contains(pagination.SearchTerm)),
                orderBy: q => q.OrderByDescending(a => a.StartDate),
                includes: new List<System.Linq.Expressions.Expression<Func<Auction, object>>>
                {
                    a => a.Season,
                    a => a.CurrentPlayer!,
                    a => a.CurrentWinningTeam!
                }
            );

            var auctionIds = paged.Items.Select(a => a.Id).ToList();
            var registrations = auctionIds.Count > 0
                ? await _unitOfWork.PlayerRegistrations.GetAsync(r => auctionIds.Contains(r.AuctionId))
                : new List<PlayerRegistration>();
            var results = auctionIds.Count > 0
                ? await _unitOfWork.AuctionResults.GetAsync(r => auctionIds.Contains(r.AuctionId))
                : new List<AuctionResult>();

            var regCounts = registrations.GroupBy(r => r.AuctionId).ToDictionary(g => g.Key, g => g.Count());
            var resGroup = results.GroupBy(r => r.AuctionId).ToDictionary(g => g.Key, g => g.ToList());

            var dtos = _mapper.Map<List<AuctionDto>>(paged.Items);
            foreach (var dto in dtos)
            {
                dto.RegisteredPlayersCount = regCounts.TryGetValue(dto.Id, out int rc) ? rc : 0;
                if (resGroup.TryGetValue(dto.Id, out var resList))
                {
                    dto.SoldPlayersCount = resList.Count(r => r.ResultType == Domain.Enums.AuctionResultType.Sold);
                    dto.UnsoldPlayersCount = resList.Count(r => r.ResultType == Domain.Enums.AuctionResultType.Unsold);
                    dto.TotalSpent = resList.Where(r => r.ResultType == Domain.Enums.AuctionResultType.Sold).Sum(r => r.FinalPrice);
                }
            }

            return ApiResponse<PagedResponse<AuctionDto>>.Ok(new PagedResponse<AuctionDto>(dtos, paged.TotalRecords, pagination.PageNumber, pagination.PageSize));
        }

        public async Task<ApiResponse<AuctionDto>> GetAuctionByIdAsync(int id)
        {
            var auctions = await _unitOfWork.Auctions.GetAsync(
                a => a.Id == id && !a.IsDeleted,
                includes: new List<System.Linq.Expressions.Expression<Func<Auction, object>>>
                {
                    a => a.Season,
                    a => a.CurrentPlayer!,
                    a => a.CurrentWinningTeam!,
                    a => a.Registrations,
                    a => a.Results
                }
            );
            var auction = auctions.FirstOrDefault();

            if (auction == null)
            {
                return ApiResponse<AuctionDto>.Fail("Auction not found.");
            }

            return ApiResponse<AuctionDto>.Ok(_mapper.Map<AuctionDto>(auction));
        }

        public async Task<ApiResponse<AuctionDto>> CreateAuctionAsync(CreateAuctionDto request)
        {
            var auction = _mapper.Map<Auction>(request);
            auction.Status = AuctionStatus.Draft;
            auction.BidTimerSeconds = request.Rule?.DefaultBidTimerSeconds ?? 20;
            auction.RemainingTimerSeconds = auction.BidTimerSeconds;

            await _unitOfWork.Auctions.AddAsync(auction);
            await _unitOfWork.SaveChangesAsync();

            // Create Auction Rule
            var rule = new AuctionRule
            {
                AuctionId = auction.Id,
                DefaultTeamPurse = request.Rule?.DefaultTeamPurse ?? 1000000000,
                MaxTeamPurse = request.Rule?.MaxTeamPurse ?? 1000000000,
                MinSquadSize = request.Rule?.MinSquadSize ?? 18,
                MaxSquadSize = request.Rule?.MaxSquadSize ?? 25,
                MaxOverseasPlayers = request.Rule?.MaxOverseasPlayers ?? 8,
                MinDomesticPlayers = request.Rule?.MinDomesticPlayers ?? 10,
                DefaultBidTimerSeconds = request.Rule?.DefaultBidTimerSeconds ?? 20,
                LowPurseThreshold = request.Rule?.LowPurseThreshold ?? 50000000,
                MaxBidPerPlayer = request.Rule?.MaxBidPerPlayer,
                AutoSellOnTimerExpiry = request.Rule?.AutoSellOnTimerExpiry ?? false
            };

            var increments = request.Rule?.BidIncrementRules?.Count > 0
                ? _mapper.Map<List<AuctionBidIncrementRule>>(request.Rule.BidIncrementRules)
                : new List<AuctionBidIncrementRule>
                {
                    new AuctionBidIncrementRule { MinPrice = 0, MaxPrice = 10000000, IncrementAmount = 1000000 },
                    new AuctionBidIncrementRule { MinPrice = 10000000, MaxPrice = 50000000, IncrementAmount = 2500000 },
                    new AuctionBidIncrementRule { MinPrice = 50000000, MaxPrice = 100000000, IncrementAmount = 5000000 },
                    new AuctionBidIncrementRule { MinPrice = 100000000, MaxPrice = 500000000, IncrementAmount = 10000000 }
                };

            rule.BidIncrementRules = increments;
            await _unitOfWork.AuctionRules.AddAsync(rule);
            await _unitOfWork.SaveChangesAsync();

            await _auditService.LogActionAsync("AUCTION_CREATED", "Auctions", "Auction", auction.Id.ToString(), null, $"Auction '{auction.Name}' created");

            return await GetAuctionByIdAsync(auction.Id);
        }

        public async Task<ApiResponse<AuctionDto>> UpdateAuctionAsync(int id, UpdateAuctionDto request)
        {
            var auction = await _unitOfWork.Auctions.GetByIdAsync(id);
            if (auction == null)
            {
                return ApiResponse<AuctionDto>.Fail("Auction not found.");
            }

            auction.Name = request.Name;
            auction.AuctionType = request.AuctionType;
            auction.StartDate = request.StartDate;
            auction.StartTime = request.StartTime;
            auction.EndTime = request.EndTime;
            auction.Status = request.Status;
            auction.Description = request.Description;

            await _unitOfWork.Auctions.UpdateAsync(auction);
            await _unitOfWork.SaveChangesAsync();

            await _auditService.LogActionAsync("AUCTION_UPDATED", "Auctions", "Auction", auction.Id.ToString(), null, $"Auction '{auction.Name}' updated to {auction.Status}");
            await _broadcaster.BroadcastAuctionStatusChangedAsync(auction.Id, auction.Status, $"Auction status changed to {auction.Status}");

            return await GetAuctionByIdAsync(auction.Id);
        }

        public async Task<ApiResponse> DeleteAuctionAsync(int id)
        {
            var auction = await _unitOfWork.Auctions.GetByIdAsync(id);
            if (auction == null)
            {
                return ApiResponse.Fail("Auction not found.");
            }

            auction.IsDeleted = true;
            await _unitOfWork.Auctions.UpdateAsync(auction);
            await _unitOfWork.SaveChangesAsync();

            await _auditService.LogActionAsync("AUCTION_DELETED", "Auctions", "Auction", auction.Id.ToString(), null, $"Auction '{auction.Name}' deleted");

            return ApiResponse.Ok("Auction deleted successfully.");
        }

        public async Task<ApiResponse<AuctionRuleDto>> GetAuctionRuleAsync(int auctionId)
        {
            var rules = await _unitOfWork.AuctionRules.GetAsync(
                r => r.AuctionId == auctionId,
                includes: new List<System.Linq.Expressions.Expression<Func<AuctionRule, object>>> { r => r.BidIncrementRules }
            );
            var rule = rules.FirstOrDefault();

            if (rule == null)
            {
                return ApiResponse<AuctionRuleDto>.Fail("Auction rules not configured.");
            }

            return ApiResponse<AuctionRuleDto>.Ok(_mapper.Map<AuctionRuleDto>(rule));
        }

        public async Task<ApiResponse<AuctionRuleDto>> UpdateAuctionRuleAsync(int auctionId, AuctionRuleDto request)
        {
            var rules = await _unitOfWork.AuctionRules.GetAsync(
                r => r.AuctionId == auctionId,
                includes: new List<System.Linq.Expressions.Expression<Func<AuctionRule, object>>> { r => r.BidIncrementRules }
            );
            var rule = rules.FirstOrDefault();

            if (rule == null)
            {
                rule = new AuctionRule { AuctionId = auctionId };
                await _unitOfWork.AuctionRules.AddAsync(rule);
            }

            rule.DefaultTeamPurse = request.DefaultTeamPurse;
            rule.MaxTeamPurse = request.MaxTeamPurse;
            rule.MinSquadSize = request.MinSquadSize;
            rule.MaxSquadSize = request.MaxSquadSize;
            rule.MaxOverseasPlayers = request.MaxOverseasPlayers;
            rule.MinDomesticPlayers = request.MinDomesticPlayers;
            rule.DefaultBidTimerSeconds = request.DefaultBidTimerSeconds;
            rule.LowPurseThreshold = request.LowPurseThreshold;
            rule.MaxBidPerPlayer = request.MaxBidPerPlayer;
            rule.AutoSellOnTimerExpiry = request.AutoSellOnTimerExpiry;

            // Update increment rules
            if (rule.BidIncrementRules.Any())
            {
                await _unitOfWork.AuctionBidIncrementRules.DeleteRangeAsync(rule.BidIncrementRules);
            }

            if (request.BidIncrementRules != null && request.BidIncrementRules.Any())
            {
                var increments = request.BidIncrementRules.Select(ir => new AuctionBidIncrementRule
                {
                    AuctionRuleId = rule.Id,
                    MinPrice = ir.MinPrice,
                    MaxPrice = ir.MaxPrice,
                    IncrementAmount = ir.IncrementAmount
                }).ToList();

                await _unitOfWork.AuctionBidIncrementRules.AddRangeAsync(increments);
            }

            await _unitOfWork.AuctionRules.UpdateAsync(rule);
            await _unitOfWork.SaveChangesAsync();

            await _auditService.LogActionAsync("AUCTION_RULES_UPDATED", "Auctions", "AuctionRule", rule.Id.ToString(), null, $"Auction rules updated for auction ID {auctionId}");

            return await GetAuctionRuleAsync(auctionId);
        }

        public async Task<ApiResponse<List<AuctionQueueItemDto>>> GetAuctionQueueAsync(int auctionId, int? setNumber = null)
        {
            var queue = await _unitOfWork.AuctionQueues.GetAsync(
                q => q.AuctionId == auctionId && (!setNumber.HasValue || q.SetNumber == setNumber.Value),
                orderBy: q => q.OrderBy(item => item.SetNumber).ThenBy(item => item.OrderIndex),
                includes: new List<System.Linq.Expressions.Expression<Func<AuctionQueue, object>>>
                {
                    q => q.Player
                }
            );

            var dtos = new List<AuctionQueueItemDto>();
            var registrations = await _unitOfWork.PlayerRegistrations.GetAsync(
                r => r.AuctionId == auctionId,
                includes: new List<System.Linq.Expressions.Expression<Func<PlayerRegistration, object>>> { r => r.Category }
            );

            var results = await _unitOfWork.AuctionResults.GetAsync(
                r => r.AuctionId == auctionId,
                includes: new List<System.Linq.Expressions.Expression<Func<AuctionResult, object>>> { r => r.WinningTeam! }
            );

            foreach (var item in queue)
            {
                var dto = _mapper.Map<AuctionQueueItemDto>(item);
                var reg = registrations.FirstOrDefault(r => r.PlayerId == item.PlayerId);
                if (reg != null)
                {
                    dto.CategoryName = reg.Category?.Name ?? "General";
                    dto.BasePrice = reg.BasePrice;
                    dto.Status = reg.AuctionStatus;
                }

                var soldResult = results.FirstOrDefault(r => r.PlayerId == item.PlayerId && r.ResultType == AuctionResultType.Sold);
                if (soldResult != null)
                {
                    dto.Status = PlayerAuctionStatus.Sold;
                    dto.SoldPrice = soldResult.FinalPrice;
                    dto.WinningTeamName = soldResult.WinningTeam?.TeamName;
                    dto.WinningTeamLogo = soldResult.WinningTeam?.Logo;
                }

                dtos.Add(dto);
            }

            return ApiResponse<List<AuctionQueueItemDto>>.Ok(dtos);
        }

        public async Task<ApiResponse> GenerateAuctionQueueAsync(GenerateQueueRequestDto request)
        {
            var registrations = await _unitOfWork.PlayerRegistrations.GetAsync(
                r => r.AuctionId == request.AuctionId && r.RegistrationStatus == RegistrationStatus.Approved && !r.IsDeleted,
                includes: new List<System.Linq.Expressions.Expression<Func<PlayerRegistration, object>>>
                {
                    r => r.Category,
                    r => r.Player
                }
            );

            if (!registrations.Any())
            {
                return ApiResponse.Fail("No approved player registrations found for this auction.");
            }

            // Remove existing queue
            var existingQueue = await _unitOfWork.AuctionQueues.GetAsync(q => q.AuctionId == request.AuctionId);
            if (existingQueue.Any())
            {
                await _unitOfWork.AuctionQueues.DeleteRangeAsync(existingQueue);
            }

            // Group and order players
            IOrderedEnumerable<PlayerRegistration> ordered;
            if (request.OrderByCategorySequence)
            {
                ordered = registrations
                    .OrderBy(r => r.Category.Sequence)
                    .ThenBy(r => r.Player.PlayerType)
                    .ThenByDescending(r => r.BasePrice);
            }
            else
            {
                ordered = registrations
                    .OrderBy(r => r.SetNumber)
                    .ThenBy(r => r.SequenceInSet)
                    .ThenByDescending(r => r.BasePrice);
            }

            int order = 1;
            var newQueue = new List<AuctionQueue>();
            foreach (var reg in ordered)
            {
                newQueue.Add(new AuctionQueue
                {
                    AuctionId = request.AuctionId,
                    PlayerId = reg.PlayerId,
                    SetNumber = reg.SetNumber > 0 ? reg.SetNumber : reg.Category.Sequence,
                    OrderIndex = order++,
                    Status = PlayerAuctionStatus.Queued,
                    RoundNumber = 1
                });
            }

            await _unitOfWork.AuctionQueues.AddRangeAsync(newQueue);
            await _unitOfWork.SaveChangesAsync();

            await _auditService.LogActionAsync("AUCTION_QUEUE_GENERATED", "Auctions", "AuctionQueue", request.AuctionId.ToString(), null, $"Generated queue with {newQueue.Count} players");

            return ApiResponse.Ok($"Generated queue with {newQueue.Count} players successfully.");
        }

        public async Task<ApiResponse> ReorderAuctionQueueAsync(ReorderQueueDto request)
        {
            var queueItems = await _unitOfWork.AuctionQueues.GetAsync(q => q.AuctionId == request.AuctionId);
            var itemMap = queueItems.ToDictionary(q => q.Id);

            foreach (var order in request.QueueOrders)
            {
                if (itemMap.TryGetValue(order.QueueId, out var item))
                {
                    item.SetNumber = order.SetNumber;
                    item.OrderIndex = order.OrderIndex;
                    await _unitOfWork.AuctionQueues.UpdateAsync(item);
                }
            }

            await _unitOfWork.SaveChangesAsync();
            await _auditService.LogActionAsync("AUCTION_QUEUE_REORDERED", "Auctions", "AuctionQueue", request.AuctionId.ToString(), null, "Queue reordered");

            return ApiResponse.Ok("Queue reordered successfully.");
        }

        public async Task<ApiResponse> AddPlayerToQueueAsync(int auctionId, int playerId, int setNumber = 1)
        {
            var exists = await _unitOfWork.AuctionQueues.AnyAsync(q => q.AuctionId == auctionId && q.PlayerId == playerId);
            if (exists)
            {
                return ApiResponse.Fail("Player is already in the auction queue.");
            }

            var maxOrder = await _unitOfWork.AuctionQueues.CountAsync(q => q.AuctionId == auctionId);
            var queueItem = new AuctionQueue
            {
                AuctionId = auctionId,
                PlayerId = playerId,
                SetNumber = setNumber,
                OrderIndex = maxOrder + 1,
                Status = PlayerAuctionStatus.Queued,
                RoundNumber = 1
            };

            await _unitOfWork.AuctionQueues.AddAsync(queueItem);
            await _unitOfWork.SaveChangesAsync();

            return ApiResponse.Ok("Player added to queue successfully.");
        }

        public async Task<ApiResponse> RemovePlayerFromQueueAsync(int auctionId, int playerId)
        {
            var items = await _unitOfWork.AuctionQueues.GetAsync(q => q.AuctionId == auctionId && q.PlayerId == playerId);
            var item = items.FirstOrDefault();

            if (item == null)
            {
                return ApiResponse.Fail("Player not found in queue.");
            }

            await _unitOfWork.AuctionQueues.DeleteAsync(item);
            await _unitOfWork.SaveChangesAsync();

            return ApiResponse.Ok("Player removed from queue successfully.");
        }

        public async Task<ApiResponse<List<PublicActiveLeagueDto>>> GetActiveLeaguesForPublicAsync()
        {
            var seasons = await _unitOfWork.Seasons.GetAsync(
                s => !s.IsDeleted,
                orderBy: q => q.OrderByDescending(s => s.StartDate),
                includes: new List<System.Linq.Expressions.Expression<Func<Season, object>>>
                {
                    s => s.Auctions,
                    s => s.Teams
                }
            );

            var list = new List<PublicActiveLeagueDto>();

            foreach (var s in seasons)
            {
                var auction = s.Auctions?.FirstOrDefault(a => !a.IsDeleted);
                if (auction == null)
                {
                    auction = new Auction
                    {
                        SeasonId = s.Id,
                        Name = $"{s.Name} Auction",
                        AuctionType = AuctionType.MegaAuction,
                        StartDate = s.StartDate,
                        Status = AuctionStatus.RegistrationOpen
                    };
                    await _unitOfWork.Auctions.AddAsync(auction);
                    await _unitOfWork.SaveChangesAsync();

                    var rule = new AuctionRule
                    {
                        AuctionId = auction.Id,
                        DefaultTeamPurse = s.FranchiseDefaultPurse ?? 1000000000,
                        MaxTeamPurse = s.FranchiseDefaultPurse ?? 1000000000,
                        MinSquadSize = 15,
                        MaxSquadSize = 25,
                        MaxOverseasPlayers = 8,
                        MinDomesticPlayers = 7,
                        DefaultBidTimerSeconds = 20,
                        LowPurseThreshold = 50000000
                    };
                    await _unitOfWork.AuctionRules.AddAsync(rule);
                    await _unitOfWork.SaveChangesAsync();
                }

                var teamCount = await _unitOfWork.Teams.CountAsync(t => t.SeasonId == s.Id && !t.IsDeleted && t.Status);
                var regCount = await _unitOfWork.PlayerRegistrations.CountAsync(r => r.AuctionId == auction.Id && !r.IsDeleted);

                var statusStr = "RegistrationOpen";
                var now = DateTime.UtcNow;
                if (s.RegistrationStartDate.HasValue && s.RegistrationEndDate.HasValue)
                {
                    if (now >= s.RegistrationStartDate.Value && now <= s.RegistrationEndDate.Value)
                    {
                        statusStr = "RegistrationOpen";
                    }
                    else if (now < s.RegistrationStartDate.Value)
                    {
                        statusStr = "RegistrationUpcoming";
                    }
                    else if (now > s.RegistrationEndDate.Value)
                    {
                        statusStr = "RegistrationClosed";
                    }
                }
                else if (s.Status == SeasonStatus.Completed || s.Status == SeasonStatus.Archived)
                {
                    statusStr = "Completed";
                }
                else
                {
                    statusStr = "RegistrationOpen";
                }

                list.Add(new PublicActiveLeagueDto
                {
                    SeasonId = s.Id,
                    AuctionId = auction.Id,
                    LeagueName = s.Name,
                    SeasonCode = s.Code,
                    Description = s.Description ?? $"{s.Name} - Official Auction League",
                    StartDate = s.StartDate,
                    EndDate = s.EndDate,
                    RegistrationStartDate = s.RegistrationStartDate,
                    RegistrationEndDate = s.RegistrationEndDate,
                    Status = statusStr,
                    RegistrationFee = 0,
                    FranchiseRegistrationFee = s.FranchiseRegistrationFee ?? 0,
                    DefaultPurse = s.FranchiseDefaultPurse ?? 1000000000,
                    FranchiseDefaultPurse = s.FranchiseDefaultPurse ?? 1000000000,
                    RegisteredTeamsCount = teamCount,
                    RegisteredPlayersCount = regCount
                });
            }

            return ApiResponse<List<PublicActiveLeagueDto>>.Ok(list);
        }

        public async Task<ApiResponse<AuctionSyncResponseDto>> SyncAuctionToCricketHeroesAsync(AuctionSyncRequestDto request)
        {
            var auctions = await _unitOfWork.Auctions.GetAsync(
                a => a.Id == request.AuctionId && !a.IsDeleted,
                includes: new List<System.Linq.Expressions.Expression<Func<Auction, object>>>
                {
                    a => a.Season,
                    a => a.Results
                }
            );
            var auction = auctions.FirstOrDefault();

            if (auction == null)
            {
                return ApiResponse<AuctionSyncResponseDto>.Fail("Auction not found.");
            }

            // Get Season Teams and their won squads
            var teams = await _unitOfWork.Teams.GetAsync(
                t => t.SeasonId == auction.SeasonId && !t.IsDeleted && t.Status,
                includes: new List<System.Linq.Expressions.Expression<Func<Team, object>>>
                {
                    t => t.SquadMembers
                }
            );

            // Get won results with player details
            var wonResults = await _unitOfWork.AuctionResults.GetAsync(
                r => r.AuctionId == auction.Id && r.ResultType == AuctionResultType.Sold,
                includes: new List<System.Linq.Expressions.Expression<Func<AuctionResult, object>>>
                {
                    r => r.Player,
                    r => r.WinningTeam!
                }
            );

            var syncPayload = new
            {
                TournamentName = string.IsNullOrWhiteSpace(request.TournamentName) ? $"{auction.Season.Name} ({auction.Name})" : request.TournamentName,
                ShortName = auction.Season.Code,
                TournamentType = "Franchise",
                Format = request.Format ?? "T20",
                Season = auction.Season.Code,
                StartDate = auction.StartDate,
                Description = $"Auto-synced from Cricket Auction ID {auction.Id} ({auction.Name})",
                Teams = teams.Select(t =>
                {
                    var teamResults = wonResults.Where(r => r.WinningTeamId == t.Id).ToList();
                    return new
                    {
                        TeamName = t.TeamName,
                        ShortName = t.ShortCode,
                        TeamLogo = t.Logo,
                        OwnerName = t.OwnerName,
                        HomeGround = t.HomeCity,
                        TeamType = "Franchise",
                        Squad = teamResults.Select(r => new
                        {
                            FullName = $"{r.Player.FirstName} {r.Player.LastName}".Trim(),
                            DisplayName = r.Player.DisplayName,
                            PlayingRole = r.Player.PlayerType.ToString(),
                            BattingStyle = r.Player.BattingStyle.ToString(),
                            BowlingStyle = r.Player.BowlingStyle.ToString(),
                            Country = r.Player.Country,
                            ProfileImage = r.Player.ProfileImage,
                            JerseyNumber = r.Player.Registrations.FirstOrDefault(reg => reg.AuctionId == auction.Id)?.JerseyNumber,
                            BoughtPrice = r.FinalPrice
                        }).ToList()
                    };
                }).ToList()
            };

            var client = new HttpClient();
            var baseUrl = string.IsNullOrWhiteSpace(request.CricketHeroesApiUrl) ? "http://localhost:5000" : request.CricketHeroesApiUrl.TrimEnd('/');
            var targetEndpoint = $"{baseUrl}/api/sync/auction-squads";

            try
            {
                var content = new StringContent(JsonSerializer.Serialize(syncPayload), Encoding.UTF8, "application/json");
                var response = await client.PostAsync(targetEndpoint, content);
                if (!response.IsSuccessStatusCode && baseUrl.Contains(":5000"))
                {
                    targetEndpoint = "http://localhost:5050/api/sync/auction-squads";
                    response = await client.PostAsync(targetEndpoint, new StringContent(JsonSerializer.Serialize(syncPayload), Encoding.UTF8, "application/json"));
                }

                if (response.IsSuccessStatusCode)
                {
                    var responseJson = await response.Content.ReadAsStringAsync();
                    using var doc = JsonDocument.Parse(responseJson);
                    var root = doc.RootElement;
                    var tournamentId = root.TryGetProperty("tournamentId", out var tid) ? tid.GetInt32() : 0;
                    var teamsCount = syncPayload.Teams.Count();
                    var playersCount = wonResults.Count;

                    try
                    {
                        await _auditService.LogActionAsync("AUCTION_SYNC_HEROES", "Auctions", "Auction", auction.Id.ToString(), null, $"Synced auction {auction.Name} squads to CricketHeroes (Tournament ID {tournamentId})");
                    }
                    catch { /* non-fatal */ }

                    return ApiResponse<AuctionSyncResponseDto>.Ok(new AuctionSyncResponseDto
                    {
                        Success = true,
                        Message = $"Successfully synced {teamsCount} teams and {playersCount} players to CricketHeroes Tournament!",
                        TournamentId = tournamentId,
                        TournamentName = syncPayload.TournamentName,
                        TeamsSynced = teamsCount,
                        PlayersSynced = playersCount,
                        SyncedTeamNames = syncPayload.Teams.Select(t => t.TeamName).ToList()
                    }, "Auction squads synced to CricketHeroes successfully.");
                }
                else
                {
                    var err = await response.Content.ReadAsStringAsync();
                    return ApiResponse<AuctionSyncResponseDto>.Fail($"CricketHeroes sync failed: {response.StatusCode} - {err}");
                }
            }
            catch (Exception ex)
            {
                return ApiResponse<AuctionSyncResponseDto>.Fail($"Failed to reach CricketHeroes API ({targetEndpoint}): {ex.Message}. Make sure CricketHeroes Backend is running on port 5050.");
            }
        }
    }
}
