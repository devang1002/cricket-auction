using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using AutoMapper;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using CricketAuction.Application.Common;
using CricketAuction.Application.DTOs.Player;
using CricketAuction.Application.DTOs.RetentionAndRelease;
using CricketAuction.Application.Interfaces.Repositories;
using CricketAuction.Application.Interfaces.Services;
using CricketAuction.Domain.Entities;
using CricketAuction.Domain.Enums;

namespace CricketAuction.Infrastructure.Services
{
    public class PlayerService : IPlayerService
    {
        private readonly IUnitOfWork _unitOfWork;
        private readonly IMapper _mapper;
        private readonly IAuditService _auditService;
        private readonly ICurrentUserService _currentUserService;
        private readonly Microsoft.Extensions.Caching.Memory.IMemoryCache? _cache;

        public PlayerService(
            IUnitOfWork unitOfWork,
            IMapper mapper,
            IAuditService auditService,
            ICurrentUserService currentUserService,
            Microsoft.Extensions.Caching.Memory.IMemoryCache? cache = null)
        {
            _unitOfWork = unitOfWork;
            _mapper = mapper;
            _auditService = auditService;
            _currentUserService = currentUserService;
            _cache = cache;
        }

        public async Task<ApiResponse<PagedResponse<PlayerDto>>> GetPlayersAsync(PaginationParams pagination, PlayerType? playerType = null, bool? isOverseas = null, string? country = null)
        {
            string cacheKey = $"auction_players_{pagination.PageNumber}_{pagination.PageSize}_{pagination.SearchTerm}_{playerType}_{isOverseas}_{country}";
            if (_cache != null && _cache.TryGetValue(cacheKey, out ApiResponse<PagedResponse<PlayerDto>>? cachedRes) && cachedRes != null)
            {
                return cachedRes;
            }
            var search = pagination.SearchTerm?.Trim().ToLower();
            var countryFilter = country?.Trim();

            var paged = string.IsNullOrWhiteSpace(search)
                ? await _unitOfWork.Players.GetPagedAsync(
                    pagination,
                    predicate: p => !p.IsDeleted &&
                                    (!playerType.HasValue || p.PlayerType == playerType.Value) &&
                                    (!isOverseas.HasValue || p.IsOverseas == isOverseas.Value) &&
                                    (string.IsNullOrEmpty(countryFilter) || p.Country == countryFilter),
                    orderBy: q => q.OrderBy(p => p.DisplayName),
                    includes: new List<System.Linq.Expressions.Expression<Func<Player, object>>>
                    {
                        p => p.CareerStats!
                    }
                  )
                : await _unitOfWork.Players.GetPagedAsync(
                    pagination,
                    predicate: p => !p.IsDeleted &&
                                    (!playerType.HasValue || p.PlayerType == playerType.Value) &&
                                    (!isOverseas.HasValue || p.IsOverseas == isOverseas.Value) &&
                                    (string.IsNullOrEmpty(countryFilter) || p.Country == countryFilter) &&
                                    (p.FirstName.ToLower().Contains(search) ||
                                     p.LastName.ToLower().Contains(search) ||
                                     p.DisplayName.ToLower().Contains(search) ||
                                     p.Country.ToLower().Contains(search)),
                    orderBy: q => q.OrderBy(p => p.DisplayName),
                    includes: new List<System.Linq.Expressions.Expression<Func<Player, object>>>
                    {
                        p => p.CareerStats!
                    }
                  );

            var dtos = _mapper.Map<List<PlayerDto>>(paged.Items);
            var response = ApiResponse<PagedResponse<PlayerDto>>.Ok(new PagedResponse<PlayerDto>(dtos, paged.TotalRecords, pagination.PageNumber, pagination.PageSize));
            _cache?.Set(cacheKey, response, TimeSpan.FromSeconds(20));
            return response;
        }

        public async Task<ApiResponse<PlayerDetailDto>> GetPlayerByIdAsync(int id)
        {
            var players = await _unitOfWork.Players.GetAsync(
                p => p.Id == id && !p.IsDeleted,
                includes: new List<System.Linq.Expressions.Expression<Func<Player, object>>>
                {
                    p => p.CareerStats!,
                    p => p.AuctionResults,
                    p => p.SquadHistories
                }
            );
            var player = players.FirstOrDefault();

            if (player == null)
            {
                return ApiResponse<PlayerDetailDto>.Fail("Player not found.");
            }

            var registrations = await _unitOfWork.PlayerRegistrations.GetAsync(
                r => r.PlayerId == id,
                includes: new List<System.Linq.Expressions.Expression<Func<PlayerRegistration, object>>>
                {
                    r => r.Auction,
                    r => r.Category
                }
            );

            var history = await _unitOfWork.AuctionResults.GetAsync(
                r => r.PlayerId == id,
                orderBy: q => q.OrderByDescending(r => r.SoldAt),
                includes: new List<System.Linq.Expressions.Expression<Func<AuctionResult, object>>>
                {
                    r => r.Auction.Season,
                    r => r.WinningTeam!
                }
            );

            var historyDtos = history.Select(h => new PlayerAuctionHistoryDto
            {
                AuctionId = h.AuctionId,
                AuctionName = h.Auction?.Name ?? "Auction",
                SeasonName = h.Auction?.Season?.Name ?? "Season",
                BasePrice = h.BasePrice,
                FinalPrice = h.FinalPrice,
                ResultType = h.ResultType,
                WinningTeamName = h.WinningTeam?.TeamName,
                WinningTeamLogo = h.WinningTeam?.Logo,
                Date = h.SoldAt
            }).ToList();

            var detailDto = new PlayerDetailDto
            {
                Player = _mapper.Map<PlayerDto>(player),
                AuctionRegistrations = _mapper.Map<List<PlayerRegistrationDto>>(registrations),
                AuctionHistory = historyDtos
            };

            return ApiResponse<PlayerDetailDto>.Ok(detailDto);
        }

        public async Task<ApiResponse<PlayerDto>> CreatePlayerAsync(CreatePlayerDto request)
        {
            var player = _mapper.Map<Player>(request);
            player.IsActive = true;
            player.FullName = $"{player.FirstName} {player.LastName}".Trim();
            if (string.IsNullOrWhiteSpace(player.FullName)) player.FullName = player.DisplayName;
            player.ShortName = player.DisplayName;
            player.PlayingRole = player.PlayerType switch
            {
                PlayerType.Batsman => "Batsman",
                PlayerType.Bowler => "Bowler",
                PlayerType.AllRounder => "AllRounder",
                PlayerType.WicketKeeper => "WicketKeeper",
                _ => "AllRounder"
            };
            player.IsRetired = false;

            await _unitOfWork.Players.AddAsync(player);
            await _unitOfWork.SaveChangesAsync();

            await _auditService.LogActionAsync("PLAYER_CREATED", "Players", "Player", player.Id.ToString(), null, $"Player '{player.DisplayName}' created");

            return ApiResponse<PlayerDto>.Ok(_mapper.Map<PlayerDto>(player), "Player created successfully.");
        }

        public async Task<ApiResponse<PlayerDto>> UpdatePlayerAsync(int id, UpdatePlayerDto request)
        {
            var player = (await _unitOfWork.Players.GetAsync(
                p => p.Id == id && !p.IsDeleted,
                includes: new List<System.Linq.Expressions.Expression<Func<Player, object>>> { p => p.CareerStats! }
            )).FirstOrDefault();

            if (player == null)
            {
                return ApiResponse<PlayerDto>.Fail("Player not found.");
            }

            player.FirstName = request.FirstName;
            player.LastName = request.LastName;
            player.DisplayName = request.DisplayName;
            player.FullName = $"{player.FirstName} {player.LastName}".Trim();
            if (string.IsNullOrWhiteSpace(player.FullName)) player.FullName = player.DisplayName;
            player.ShortName = player.DisplayName;
            player.DateOfBirth = request.DateOfBirth;
            player.Nationality = request.Nationality;
            player.Country = request.Country;
            player.IsOverseas = request.IsOverseas;
            player.PlayerType = request.PlayerType;
            player.PlayingRole = player.PlayerType switch
            {
                PlayerType.Batsman => "Batsman",
                PlayerType.Bowler => "Bowler",
                PlayerType.AllRounder => "AllRounder",
                PlayerType.WicketKeeper => "WicketKeeper",
                _ => "AllRounder"
            };
            player.BattingStyle = request.BattingStyle;
            player.BowlingStyle = request.BowlingStyle;
            player.BowlingType = request.BowlingType;
            player.WicketKeeper = request.WicketKeeper;
            player.ProfileImage = request.ProfileImage;
            player.Biography = request.Biography;
            player.IsActive = request.IsActive;

            if (request.CareerStats != null)
            {
                if (player.CareerStats == null)
                {
                    player.CareerStats = _mapper.Map<PlayerCareerStats>(request.CareerStats);
                    player.CareerStats.PlayerId = player.Id;
                }
                else
                {
                    _mapper.Map(request.CareerStats, player.CareerStats);
                }
            }

            await _unitOfWork.Players.UpdateAsync(player);
            await _unitOfWork.SaveChangesAsync();

            await _auditService.LogActionAsync("PLAYER_UPDATED", "Players", "Player", player.Id.ToString(), null, $"Player '{player.DisplayName}' updated");

            return ApiResponse<PlayerDto>.Ok(_mapper.Map<PlayerDto>(player), "Player updated successfully.");
        }

        public async Task<ApiResponse> DeletePlayerAsync(int id)
        {
            var player = await _unitOfWork.Players.GetByIdAsync(id);
            if (player == null)
            {
                return ApiResponse.Fail("Player not found.");
            }

            player.IsDeleted = true;
            await _unitOfWork.Players.UpdateAsync(player);
            await _unitOfWork.SaveChangesAsync();

            await _auditService.LogActionAsync("PLAYER_DELETED", "Players", "Player", player.Id.ToString(), null, $"Player '{player.DisplayName}' deleted");

            return ApiResponse.Ok("Player deleted successfully.");
        }

        public async Task<ApiResponse<List<PlayerCategoryDto>>> GetCategoriesAsync()
        {
            var categories = await _unitOfWork.PlayerCategories.GetAsync(
                orderBy: q => q.OrderBy(c => c.Sequence),
                includes: new List<System.Linq.Expressions.Expression<Func<PlayerCategory, object>>> { c => c.Registrations }
            );

            return ApiResponse<List<PlayerCategoryDto>>.Ok(_mapper.Map<List<PlayerCategoryDto>>(categories));
        }

        public async Task<ApiResponse<PlayerCategoryDto>> CreateCategoryAsync(CreatePlayerCategoryDto request)
        {
            var cat = _mapper.Map<PlayerCategory>(request);
            cat.IsActive = true;

            await _unitOfWork.PlayerCategories.AddAsync(cat);
            await _unitOfWork.SaveChangesAsync();

            await _auditService.LogActionAsync("CATEGORY_CREATED", "Categories", "PlayerCategory", cat.Id.ToString(), null, $"Category '{cat.Name}' created");

            return ApiResponse<PlayerCategoryDto>.Ok(_mapper.Map<PlayerCategoryDto>(cat), "Category created successfully.");
        }

        public async Task<ApiResponse<PlayerCategoryDto>> UpdateCategoryAsync(int id, UpdatePlayerCategoryDto request)
        {
            var cat = await _unitOfWork.PlayerCategories.GetByIdAsync(id);
            if (cat == null)
            {
                return ApiResponse<PlayerCategoryDto>.Fail("Category not found.");
            }

            cat.Name = request.Name;
            cat.Description = request.Description;
            cat.DefaultBasePrice = request.DefaultBasePrice;
            cat.Sequence = request.Sequence;
            cat.IsActive = request.IsActive;

            await _unitOfWork.PlayerCategories.UpdateAsync(cat);
            await _unitOfWork.SaveChangesAsync();

            await _auditService.LogActionAsync("CATEGORY_UPDATED", "Categories", "PlayerCategory", cat.Id.ToString(), null, $"Category '{cat.Name}' updated");

            return ApiResponse<PlayerCategoryDto>.Ok(_mapper.Map<PlayerCategoryDto>(cat), "Category updated successfully.");
        }

        public async Task<ApiResponse> DeleteCategoryAsync(int id)
        {
            var cat = await _unitOfWork.PlayerCategories.GetByIdAsync(id);
            if (cat == null)
            {
                return ApiResponse.Fail("Category not found.");
            }

            cat.IsDeleted = true;
            await _unitOfWork.PlayerCategories.UpdateAsync(cat);
            await _unitOfWork.SaveChangesAsync();

            return ApiResponse.Ok("Category deleted successfully.");
        }

        public async Task<ApiResponse<PagedResponse<PlayerRegistrationDto>>> GetRegistrationsAsync(PaginationParams pagination, int? auctionId = null, RegistrationStatus? status = null)
        {
            var paged = await _unitOfWork.PlayerRegistrations.GetPagedAsync(
                pagination,
                predicate: r => !r.IsDeleted &&
                                (!auctionId.HasValue || r.AuctionId == auctionId.Value) &&
                                (!status.HasValue || r.RegistrationStatus == status.Value) &&
                                (string.IsNullOrEmpty(pagination.SearchTerm) ||
                                 r.Player.DisplayName.Contains(pagination.SearchTerm) ||
                                 r.Category.Name.Contains(pagination.SearchTerm)),
                orderBy: q => q.OrderBy(r => r.SetNumber).ThenBy(r => r.SequenceInSet),
                includes: new List<System.Linq.Expressions.Expression<Func<PlayerRegistration, object>>>
                {
                    r => r.Player.CareerStats!,
                    r => r.Auction,
                    r => r.Category
                }
            );

            var dtos = _mapper.Map<List<PlayerRegistrationDto>>(paged.Items);
            return ApiResponse<PagedResponse<PlayerRegistrationDto>>.Ok(new PagedResponse<PlayerRegistrationDto>(dtos, paged.TotalRecords, pagination.PageNumber, pagination.PageSize));
        }

        public async Task<ApiResponse<PlayerRegistrationDto>> RegisterPlayerAsync(RegisterPlayerDto request)
        {
            var category = await _unitOfWork.PlayerCategories.GetByIdAsync(request.CategoryId);
            if (category == null)
            {
                return ApiResponse<PlayerRegistrationDto>.Fail("Category not found.");
            }

            var basePrice = request.CustomBasePrice ?? request.BasePrice ?? category.DefaultBasePrice;

            var existingReg = (await _unitOfWork.PlayerRegistrations.GetAsync(
                r => r.AuctionId == request.AuctionId && r.PlayerId == request.PlayerId,
                includes: new List<System.Linq.Expressions.Expression<Func<PlayerRegistration, object>>>
                {
                    r => r.Player,
                    r => r.Auction,
                    r => r.Category
                }
            )).FirstOrDefault();

            if (existingReg != null)
            {
                // Update existing registration with new base price, category and status
                existingReg.CategoryId = request.CategoryId;
                existingReg.BasePrice = basePrice;
                if (request.JerseyNumber.HasValue) existingReg.JerseyNumber = request.JerseyNumber;
                if (request.SetNumber > 0) existingReg.SetNumber = request.SetNumber;
                existingReg.RegistrationStatus = RegistrationStatus.Approved;
                existingReg.AuctionStatus = PlayerAuctionStatus.Queued;
                existingReg.ApprovedBy = _currentUserService.Username ?? "Admin";
                existingReg.ApprovedAt = DateTime.UtcNow;

                await _unitOfWork.PlayerRegistrations.UpdateAsync(existingReg);

                // Ensure player is active in the auction queue
                var queueExists = await _unitOfWork.AuctionQueues.AnyAsync(q => q.AuctionId == existingReg.AuctionId && q.PlayerId == existingReg.PlayerId);
                if (!queueExists)
                {
                    var count = await _unitOfWork.AuctionQueues.CountAsync(q => q.AuctionId == existingReg.AuctionId);
                    await _unitOfWork.AuctionQueues.AddAsync(new AuctionQueue
                    {
                        AuctionId = existingReg.AuctionId,
                        PlayerId = existingReg.PlayerId,
                        SetNumber = existingReg.SetNumber,
                        OrderIndex = count + 1,
                        Status = PlayerAuctionStatus.Queued,
                        RoundNumber = 1
                    });
                }
                else
                {
                    var queueItems = await _unitOfWork.AuctionQueues.GetAsync(q => q.AuctionId == existingReg.AuctionId && q.PlayerId == existingReg.PlayerId);
                    var qItem = queueItems.FirstOrDefault();
                    if (qItem != null)
                    {
                        qItem.SetNumber = existingReg.SetNumber;
                        if (qItem.Status == PlayerAuctionStatus.Withdrawn || qItem.Status == PlayerAuctionStatus.Pending)
                        {
                            qItem.Status = PlayerAuctionStatus.Queued;
                        }
                        await _unitOfWork.AuctionQueues.UpdateAsync(qItem);
                    }
                }

                await _unitOfWork.SaveChangesAsync();
                await _auditService.LogActionAsync("PLAYER_REGISTRATION_UPDATED", "Players", "PlayerRegistration", existingReg.Id.ToString(), null, $"Player ID {request.PlayerId} registration updated with base price {basePrice}");

                return ApiResponse<PlayerRegistrationDto>.Ok(_mapper.Map<PlayerRegistrationDto>(existingReg), "Player base price and auction category updated successfully.");
            }

            var reg = new PlayerRegistration
            {
                AuctionId = request.AuctionId,
                PlayerId = request.PlayerId,
                CategoryId = request.CategoryId,
                BasePrice = basePrice,
                JerseyNumber = request.JerseyNumber,
                SetNumber = request.SetNumber > 0 ? request.SetNumber : 1,
                RegistrationStatus = RegistrationStatus.Approved,
                AuctionStatus = PlayerAuctionStatus.Queued,
                ApprovedBy = _currentUserService.Username ?? "Admin",
                ApprovedAt = DateTime.UtcNow
            };

            await _unitOfWork.PlayerRegistrations.AddAsync(reg);
            await _unitOfWork.SaveChangesAsync();

            // Add to queue
            var queueCount = await _unitOfWork.AuctionQueues.CountAsync(q => q.AuctionId == reg.AuctionId);
            await _unitOfWork.AuctionQueues.AddAsync(new AuctionQueue
            {
                AuctionId = reg.AuctionId,
                PlayerId = reg.PlayerId,
                SetNumber = reg.SetNumber,
                OrderIndex = queueCount + 1,
                Status = PlayerAuctionStatus.Queued,
                RoundNumber = 1
            });
            await _unitOfWork.SaveChangesAsync();

            await _auditService.LogActionAsync("PLAYER_REGISTERED", "Players", "PlayerRegistration", reg.Id.ToString(), null, $"Player ID {request.PlayerId} registered for auction ID {request.AuctionId} with base price {basePrice}");

            return ApiResponse<PlayerRegistrationDto>.Ok(_mapper.Map<PlayerRegistrationDto>(reg), "Player registered and approved for auction pool successfully.");
        }

        public async Task<ApiResponse> BulkRegisterPlayersAsync(BulkRegisterPlayersDto request)
        {
            var category = await _unitOfWork.PlayerCategories.GetByIdAsync(request.CategoryId);
            if (category == null)
            {
                return ApiResponse.Fail("Category not found.");
            }

            var basePrice = request.CustomBasePrice ?? request.BasePrice ?? category.DefaultBasePrice;
            var newRegs = new List<PlayerRegistration>();

            foreach (var pid in request.PlayerIds)
            {
                var existing = (await _unitOfWork.PlayerRegistrations.GetAsync(r => r.AuctionId == request.AuctionId && r.PlayerId == pid)).FirstOrDefault();
                if (existing == null)
                {
                    newRegs.Add(new PlayerRegistration
                    {
                        AuctionId = request.AuctionId,
                        PlayerId = pid,
                        CategoryId = request.CategoryId,
                        BasePrice = basePrice,
                        SetNumber = request.SetNumber > 0 ? request.SetNumber : 1,
                        RegistrationStatus = RegistrationStatus.Approved,
                        AuctionStatus = PlayerAuctionStatus.Queued,
                        ApprovedBy = _currentUserService.Username ?? "Admin",
                        ApprovedAt = DateTime.UtcNow
                    });
                }
                else
                {
                    existing.CategoryId = request.CategoryId;
                    existing.BasePrice = basePrice;
                    existing.SetNumber = request.SetNumber > 0 ? request.SetNumber : existing.SetNumber;
                    existing.RegistrationStatus = RegistrationStatus.Approved;
                    existing.AuctionStatus = PlayerAuctionStatus.Queued;
                    existing.ApprovedBy = _currentUserService.Username ?? "Admin";
                    existing.ApprovedAt = DateTime.UtcNow;
                    await _unitOfWork.PlayerRegistrations.UpdateAsync(existing);
                }
            }

            if (newRegs.Count > 0)
            {
                await _unitOfWork.PlayerRegistrations.AddRangeAsync(newRegs);
            }
            await _unitOfWork.SaveChangesAsync();

            return ApiResponse.Ok($"Processed {request.PlayerIds.Count} players for tournament auction pool.");
        }

        public async Task<ApiResponse<PlayerRegistrationDto>> ApproveRegistrationAsync(ApproveRegistrationDto request)
        {
            var reg = (await _unitOfWork.PlayerRegistrations.GetAsync(
                r => r.Id == request.RegistrationId,
                includes: new List<System.Linq.Expressions.Expression<Func<PlayerRegistration, object>>>
                {
                    r => r.Player,
                    r => r.Auction,
                    r => r.Category
                }
            )).FirstOrDefault();

            if (reg == null)
            {
                return ApiResponse<PlayerRegistrationDto>.Fail("Registration not found.");
            }

            reg.RegistrationStatus = request.IsApproved ? RegistrationStatus.Approved : RegistrationStatus.Rejected;
            reg.AuctionStatus = request.IsApproved ? PlayerAuctionStatus.Queued : PlayerAuctionStatus.Withdrawn;
            reg.ApprovedBy = _currentUserService.Username ?? "Admin";
            reg.ApprovedAt = DateTime.UtcNow;

            if (request.CategoryId.HasValue && request.CategoryId.Value > 0)
            {
                reg.CategoryId = request.CategoryId.Value;
            }

            var effectiveBasePrice = request.FinalBasePrice ?? request.BasePrice;
            if (effectiveBasePrice.HasValue && effectiveBasePrice.Value >= 0)
            {
                reg.BasePrice = effectiveBasePrice.Value;
            }

            if (request.SetNumber.HasValue && request.SetNumber.Value > 0)
            {
                reg.SetNumber = request.SetNumber.Value;
            }

            await _unitOfWork.PlayerRegistrations.UpdateAsync(reg);

            // Add or update in queue if approved
            if (request.IsApproved)
            {
                var queueExists = await _unitOfWork.AuctionQueues.AnyAsync(q => q.AuctionId == reg.AuctionId && q.PlayerId == reg.PlayerId);
                if (!queueExists)
                {
                    var count = await _unitOfWork.AuctionQueues.CountAsync(q => q.AuctionId == reg.AuctionId);
                    await _unitOfWork.AuctionQueues.AddAsync(new AuctionQueue
                    {
                        AuctionId = reg.AuctionId,
                        PlayerId = reg.PlayerId,
                        SetNumber = reg.SetNumber,
                        OrderIndex = count + 1,
                        Status = PlayerAuctionStatus.Queued,
                        RoundNumber = 1
                    });
                }
                else
                {
                    var queueItems = await _unitOfWork.AuctionQueues.GetAsync(q => q.AuctionId == reg.AuctionId && q.PlayerId == reg.PlayerId);
                    var qItem = queueItems.FirstOrDefault();
                    if (qItem != null)
                    {
                        qItem.SetNumber = reg.SetNumber;
                        if (qItem.Status == PlayerAuctionStatus.Withdrawn || qItem.Status == PlayerAuctionStatus.Pending)
                        {
                            qItem.Status = PlayerAuctionStatus.Queued;
                        }
                        await _unitOfWork.AuctionQueues.UpdateAsync(qItem);
                    }
                }
            }

            await _unitOfWork.SaveChangesAsync();

            await _auditService.LogActionAsync(request.IsApproved ? "REGISTRATION_APPROVED" : "REGISTRATION_REJECTED", "Players", "PlayerRegistration", reg.Id.ToString(), null, $"Registration for {reg.Player?.DisplayName} {reg.RegistrationStatus} with BasePrice {reg.BasePrice}");

            return ApiResponse<PlayerRegistrationDto>.Ok(_mapper.Map<PlayerRegistrationDto>(reg), $"Player registration {(request.IsApproved ? "approved and updated" : "rejected")} successfully.");
        }

        public async Task<ApiResponse> BulkUpdateRegistrationsAsync(BulkUpdateRegistrationsDto request)
        {
            if (request == null) return ApiResponse.Fail("Invalid request payload.");

            var effectiveBasePrice = request.CustomBasePrice ?? request.BasePrice;

            List<PlayerRegistration> targetRegs;
            if (request.RegistrationIds != null && request.RegistrationIds.Count > 0)
            {
                targetRegs = (await _unitOfWork.PlayerRegistrations.GetAsync(r => request.RegistrationIds.Contains(r.Id))).ToList();
            }
            else if (request.AuctionId.HasValue && request.AuctionId.Value > 0)
            {
                targetRegs = (await _unitOfWork.PlayerRegistrations.GetAsync(r => r.AuctionId == request.AuctionId.Value)).ToList();
            }
            else
            {
                return ApiResponse.Fail("No target player registrations or tournament specified.");
            }

            if (targetRegs.Count == 0)
            {
                return ApiResponse.Fail("No matching player registrations found.");
            }

            foreach (var reg in targetRegs)
            {
                if (request.CategoryId.HasValue && request.CategoryId.Value > 0)
                {
                    reg.CategoryId = request.CategoryId.Value;
                }

                if (effectiveBasePrice.HasValue && effectiveBasePrice.Value >= 0)
                {
                    reg.BasePrice = effectiveBasePrice.Value;
                }

                if (request.SetNumber.HasValue && request.SetNumber.Value > 0)
                {
                    reg.SetNumber = request.SetNumber.Value;
                }

                if (request.IsApproved.HasValue)
                {
                    reg.RegistrationStatus = request.IsApproved.Value ? RegistrationStatus.Approved : RegistrationStatus.Rejected;
                    reg.AuctionStatus = request.IsApproved.Value ? PlayerAuctionStatus.Queued : PlayerAuctionStatus.Withdrawn;
                    reg.ApprovedBy = _currentUserService.Username ?? "Admin";
                    reg.ApprovedAt = DateTime.UtcNow;

                    if (request.IsApproved.Value)
                    {
                        var queueExists = await _unitOfWork.AuctionQueues.AnyAsync(q => q.AuctionId == reg.AuctionId && q.PlayerId == reg.PlayerId);
                        if (!queueExists)
                        {
                            var count = await _unitOfWork.AuctionQueues.CountAsync(q => q.AuctionId == reg.AuctionId);
                            await _unitOfWork.AuctionQueues.AddAsync(new AuctionQueue
                            {
                                AuctionId = reg.AuctionId,
                                PlayerId = reg.PlayerId,
                                SetNumber = reg.SetNumber,
                                OrderIndex = count + 1,
                                Status = PlayerAuctionStatus.Queued,
                                RoundNumber = 1
                            });
                        }
                        else
                        {
                            var queueItems = await _unitOfWork.AuctionQueues.GetAsync(q => q.AuctionId == reg.AuctionId && q.PlayerId == reg.PlayerId);
                            var qItem = queueItems.FirstOrDefault();
                            if (qItem != null)
                            {
                                qItem.SetNumber = reg.SetNumber;
                                if (qItem.Status == PlayerAuctionStatus.Withdrawn || qItem.Status == PlayerAuctionStatus.Pending)
                                {
                                    qItem.Status = PlayerAuctionStatus.Queued;
                                }
                                await _unitOfWork.AuctionQueues.UpdateAsync(qItem);
                            }
                        }
                    }
                }

                await _unitOfWork.PlayerRegistrations.UpdateAsync(reg);
            }

            await _unitOfWork.SaveChangesAsync();
            await _auditService.LogActionAsync("BULK_PLAYER_REGISTRATIONS_UPDATED", "Players", "PlayerRegistration", null, null, $"Bulk updated {targetRegs.Count} registrations with BasePrice {effectiveBasePrice}");

            return ApiResponse.Ok($"Successfully updated {targetRegs.Count} players with new base price / tier.");
        }

        public async Task<ApiResponse<PlayerRegistrationDto>> SelfNominatePlayerAsync(SelfNominatePlayerDto request)
        {
            var auction = request.AuctionId > 0 ? await _unitOfWork.Auctions.GetByIdAsync(request.AuctionId) : null;
            if (auction == null)
            {
                var seasonAuctions = await _unitOfWork.Auctions.GetAsync(a => (a.SeasonId == request.AuctionId || (request.SeasonId.HasValue && a.SeasonId == request.SeasonId.Value)) && !a.IsDeleted);
                auction = seasonAuctions.FirstOrDefault();
                if (auction == null)
                {
                    var targetSeason = await _unitOfWork.Seasons.GetByIdAsync(request.AuctionId);
                    if (targetSeason == null && request.SeasonId.HasValue)
                    {
                        targetSeason = await _unitOfWork.Seasons.GetByIdAsync(request.SeasonId.Value);
                    }

                    if (targetSeason != null)
                    {
                        auction = new Auction
                        {
                            SeasonId = targetSeason.Id,
                            Name = $"{targetSeason.Name} Auction",
                            AuctionType = AuctionType.MegaAuction,
                            StartDate = targetSeason.StartDate,
                            Status = AuctionStatus.RegistrationOpen
                        };
                        await _unitOfWork.Auctions.AddAsync(auction);
                        await _unitOfWork.SaveChangesAsync();
                    }
                }
            }

            if (auction == null)
            {
                return ApiResponse<PlayerRegistrationDto>.Fail("Selected league / auction not found.");
            }

            // Validate Season Registration Window & Status
            var season = await _unitOfWork.Seasons.GetByIdAsync(auction.SeasonId);
            if (season != null)
            {
                if (season.IsDeleted || season.Status == SeasonStatus.Completed || season.Status == SeasonStatus.Archived)
                {
                    return ApiResponse<PlayerRegistrationDto>.Fail("This tournament season is completed or archived.");
                }

                var now = DateTime.UtcNow;
                if (season.RegistrationEndDate.HasValue && now > season.RegistrationEndDate.Value)
                {
                    return ApiResponse<PlayerRegistrationDto>.Fail($"Registration is closed for this tournament. The registration deadline was {season.RegistrationEndDate.Value:dd/MM/yyyy}.");
                }

                if (season.RegistrationStartDate.HasValue && now < season.RegistrationStartDate.Value)
                {
                    return ApiResponse<PlayerRegistrationDto>.Fail($"Registration has not opened yet. Registration begins on {season.RegistrationStartDate.Value:dd/MM/yyyy}.");
                }
            }

            // Check if player profile exists or create one
            var displayName = $"{request.FirstName.Trim()} {request.LastName.Trim()}".Trim();
            var existingPlayers = await _unitOfWork.Players.GetAsync(p => p.DisplayName.ToLower() == displayName.ToLower() && !p.IsDeleted);
            var player = existingPlayers.FirstOrDefault();

            if (player == null)
            {
                player = new Player
                {
                    FirstName = request.FirstName.Trim(),
                    LastName = request.LastName.Trim(),
                    DisplayName = displayName,
                    Country = string.IsNullOrWhiteSpace(request.Country) ? "India" : request.Country,
                    Nationality = string.IsNullOrWhiteSpace(request.Country) ? "Indian" : request.Country,
                    IsOverseas = !string.Equals(request.Country, "India", StringComparison.OrdinalIgnoreCase),
                    PlayerType = request.PlayerType,
                    BattingStyle = request.BattingStyle,
                    BowlingStyle = request.BowlingStyle,
                    BowlingType = request.BowlingType,
                    WicketKeeper = request.WicketKeeper,
                    DateOfBirth = request.DateOfBirth,
                    Biography = request.Biography,
                    ProfileImage = string.IsNullOrWhiteSpace(request.ProfileImage) ? "https://images.unsplash.com/photo-1534447677768-be436bb09401?w=150" : request.ProfileImage,
                    IsActive = true
                };

                await _unitOfWork.Players.AddAsync(player);
                await _unitOfWork.SaveChangesAsync();

                // Create initial career stats
                var stats = new PlayerCareerStats
                {
                    PlayerId = player.Id,
                    Matches = 0,
                    Runs = 0,
                    Wickets = 0,
                    BattingAverage = 0,
                    StrikeRate = 0,
                    BowlingAverage = 0,
                    Economy = 0
                };
                await _unitOfWork.PlayerCareerStats.AddAsync(stats);
                await _unitOfWork.SaveChangesAsync();
            }

            // Get default category
            var categories = await _unitOfWork.PlayerCategories.GetAsync(c => c.IsActive, orderBy: q => q.OrderBy(c => c.Sequence));
            var defaultCategory = categories.FirstOrDefault() ?? new PlayerCategory { Id = 1, DefaultBasePrice = 20000000 };

            var basePrice = request.RequestedBasePrice.HasValue && request.RequestedBasePrice.Value > 0
                ? request.RequestedBasePrice.Value
                : defaultCategory.DefaultBasePrice;

            // Check if already registered for this auction
            var existingRegList = await _unitOfWork.PlayerRegistrations.GetAsync(r => r.AuctionId == auction.Id && r.PlayerId == player.Id && !r.IsDeleted);
            var existingReg = existingRegList.FirstOrDefault();
            if (existingReg != null)
            {
                if (existingReg.RegistrationStatus == RegistrationStatus.Rejected || existingReg.RegistrationStatus == RegistrationStatus.Withdrawn)
                {
                    // Allow re-applying by updating rejected registration back to Pending
                    existingReg.RegistrationStatus = RegistrationStatus.Pending;
                    existingReg.AuctionStatus = PlayerAuctionStatus.Pending;
                    existingReg.BasePrice = basePrice;
                    existingReg.JerseyNumber = request.JerseyNumber;
                    existingReg.ApprovedBy = null;
                    existingReg.ApprovedAt = null;
                    await _unitOfWork.PlayerRegistrations.UpdateAsync(existingReg);
                    await _unitOfWork.SaveChangesAsync();
                    return ApiResponse<PlayerRegistrationDto>.Ok(_mapper.Map<PlayerRegistrationDto>(existingReg), "Re-application submitted successfully. Awaiting administrator review.");
                }
                else
                {
                    return ApiResponse<PlayerRegistrationDto>.Fail("You have already applied/registered for this league auction.");
                }
            }

            var reg = new PlayerRegistration
            {
                AuctionId = auction.Id,
                PlayerId = player.Id,
                CategoryId = defaultCategory.Id,
                BasePrice = basePrice,
                JerseyNumber = request.JerseyNumber,
                SetNumber = 1,
                RegistrationStatus = RegistrationStatus.Pending,
                AuctionStatus = PlayerAuctionStatus.Pending
            };

            await _unitOfWork.PlayerRegistrations.AddAsync(reg);
            await _unitOfWork.SaveChangesAsync();

            // Create or update Player User Account with manual password
            if (!string.IsNullOrWhiteSpace(request.Password) && !string.IsNullOrWhiteSpace(request.Email))
            {
                var existingUser = (await _unitOfWork.Users.GetAsync(u => u.Email == request.Email.Trim())).FirstOrDefault();
                if (existingUser == null)
                {
                    var username = request.Email.Split('@')[0].ToLower();
                    var baseUsername = username;
                    int suffix = 1;
                    while (await _unitOfWork.Users.AnyAsync(u => u.Username == username))
                    {
                        username = $"{baseUsername}{suffix++}";
                    }

                    var roles = await _unitOfWork.Roles.GetAsync(r => r.Name == "Viewer");
                    var viewerRole = roles.FirstOrDefault();

                    var newUser = new User
                    {
                        Username = username,
                        Email = request.Email.Trim(),
                        PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),
                        FullName = player.DisplayName,
                        PhoneNumber = request.PhoneNumber,
                        RoleType = UserRoleType.Viewer,
                        RoleId = viewerRole?.Id,
                        IsActive = true
                    };
                    await _unitOfWork.Users.AddAsync(newUser);
                    await _unitOfWork.SaveChangesAsync();
                }
                else
                {
                    existingUser.PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password);
                    await _unitOfWork.Users.UpdateAsync(existingUser);
                    await _unitOfWork.SaveChangesAsync();
                }
            }

            await _auditService.LogActionAsync("PLAYER_SELF_NOMINATION", "Players", "PlayerRegistration", reg.Id.ToString(), null, $"Player '{player.DisplayName}' submitted nomination for auction {auction.Name} (Email: {request.Email}, Phone: {request.PhoneNumber})");

            var result = (await _unitOfWork.PlayerRegistrations.GetAsync(
                r => r.Id == reg.Id,
                includes: new List<System.Linq.Expressions.Expression<Func<PlayerRegistration, object>>>
                {
                    r => r.Player,
                    r => r.Auction,
                    r => r.Category
                }
            )).First();

            return ApiResponse<PlayerRegistrationDto>.Ok(_mapper.Map<PlayerRegistrationDto>(result), "Your league registration application has been submitted successfully! You will be notified once the organizer reviews your profile.");
        }
    }

    public class RetentionService : IRetentionService
    {
        private readonly IUnitOfWork _unitOfWork;
        private readonly IMapper _mapper;
        private readonly IAuditService _auditService;
        private readonly ICurrentUserService _currentUserService;

        public RetentionService(
            IUnitOfWork unitOfWork,
            IMapper mapper,
            IAuditService auditService,
            ICurrentUserService currentUserService)
        {
            _unitOfWork = unitOfWork;
            _mapper = mapper;
            _auditService = auditService;
            _currentUserService = currentUserService;
        }

        public async Task<ApiResponse<List<RetentionDto>>> GetRetentionsAsync(int? seasonId = null, int? teamId = null)
        {
            var retentions = await _unitOfWork.PlayerRetentions.GetAsync(
                r => (!seasonId.HasValue || r.SeasonId == seasonId.Value) &&
                     (!teamId.HasValue || r.TeamId == teamId.Value),
                includes: new List<System.Linq.Expressions.Expression<Func<PlayerRetention, object>>>
                {
                    r => r.Player,
                    r => r.Team,
                    r => r.Season
                }
            );

            return ApiResponse<List<RetentionDto>>.Ok(_mapper.Map<List<RetentionDto>>(retentions));
        }

        public async Task<ApiResponse<RetentionDto>> CreateRetentionAsync(CreateRetentionDto request)
        {
            var team = await _unitOfWork.Teams.GetByIdAsync(request.TeamId);
            if (team == null)
            {
                return ApiResponse<RetentionDto>.Fail("Team not found.");
            }

            if (team.CurrentPurse < request.RetentionPrice)
            {
                return ApiResponse<RetentionDto>.Fail("Team has insufficient purse for this retention price.");
            }

            var retention = new PlayerRetention
            {
                SeasonId = request.SeasonId,
                TeamId = request.TeamId,
                PlayerId = request.PlayerId,
                RetentionPrice = request.RetentionPrice,
                Status = RetentionStatus.Pending
            };

            await _unitOfWork.PlayerRetentions.AddAsync(retention);
            await _unitOfWork.SaveChangesAsync();

            await _auditService.LogActionAsync("RETENTION_REQUESTED", "Retention", "PlayerRetention", retention.Id.ToString(), null, $"Retention requested for player ID {request.PlayerId} at ₹{(request.RetentionPrice / 10000000m):F2} Cr");

            return ApiResponse<RetentionDto>.Ok(_mapper.Map<RetentionDto>(retention), "Retention request submitted.");
        }

        public async Task<ApiResponse<RetentionDto>> ApproveRetentionAsync(ApproveRetentionDto request)
        {
            var retention = (await _unitOfWork.PlayerRetentions.GetAsync(
                r => r.Id == request.RetentionId,
                includes: new List<System.Linq.Expressions.Expression<Func<PlayerRetention, object>>>
                {
                    r => r.Player,
                    r => r.Team,
                    r => r.Season
                }
            )).FirstOrDefault();

            if (retention == null)
            {
                return ApiResponse<RetentionDto>.Fail("Retention request not found.");
            }

            retention.Status = request.IsApproved ? RetentionStatus.Approved : RetentionStatus.Rejected;
            retention.ApprovedBy = _currentUserService.Username ?? "Admin";
            retention.ApprovedAt = DateTime.UtcNow;

            if (request.IsApproved)
            {
                var team = retention.Team;
                var balanceBefore = team.CurrentPurse;
                team.CurrentPurse -= retention.RetentionPrice;
                var balanceAfter = team.CurrentPurse;
                await _unitOfWork.Teams.UpdateAsync(team);

                // Add to Squad
                await _unitOfWork.TeamSquads.AddAsync(new TeamSquad
                {
                    TeamId = retention.TeamId,
                    SeasonId = retention.SeasonId,
                    PlayerId = retention.PlayerId,
                    BoughtPrice = retention.RetentionPrice,
                    IsRetained = true,
                    JoinedAt = DateTime.UtcNow
                });

                // Add Purse Transaction
                await _unitOfWork.TeamPurseTransactions.AddAsync(new TeamPurseTransaction
                {
                    TeamId = retention.TeamId,
                    PlayerId = retention.PlayerId,
                    TransactionType = TransactionType.Retention,
                    Amount = retention.RetentionPrice,
                    BalanceBefore = balanceBefore,
                    BalanceAfter = balanceAfter,
                    Description = $"Retained {retention.Player?.DisplayName} for ₹{(retention.RetentionPrice / 10000000m):F2} Cr"
                });
            }

            await _unitOfWork.PlayerRetentions.UpdateAsync(retention);
            await _unitOfWork.SaveChangesAsync();

            await _auditService.LogActionAsync(request.IsApproved ? "RETENTION_APPROVED" : "RETENTION_REJECTED", "Retention", "PlayerRetention", retention.Id.ToString(), null, $"Retention for {retention.Player?.DisplayName} {retention.Status}");

            return ApiResponse<RetentionDto>.Ok(_mapper.Map<RetentionDto>(retention), $"Retention {(request.IsApproved ? "approved" : "rejected")} successfully.");
        }

        public async Task<ApiResponse<List<ReleaseDto>>> GetReleasesAsync(int? seasonId = null, int? teamId = null)
        {
            var releases = await _unitOfWork.PlayerReleases.GetAsync(
                r => (!seasonId.HasValue || r.SeasonId == seasonId.Value) &&
                     (!teamId.HasValue || r.TeamId == teamId.Value),
                includes: new List<System.Linq.Expressions.Expression<Func<PlayerRelease, object>>>
                {
                    r => r.Player,
                    r => r.Team,
                    r => r.Season
                }
            );

            return ApiResponse<List<ReleaseDto>>.Ok(_mapper.Map<List<ReleaseDto>>(releases));
        }

        public async Task<ApiResponse<ReleaseDto>> CreateReleaseAsync(CreateReleaseDto request)
        {
            var squadMember = (await _unitOfWork.TeamSquads.GetAsync(
                s => s.TeamId == request.TeamId && s.PlayerId == request.PlayerId && s.SeasonId == request.SeasonId
            )).FirstOrDefault();

            if (squadMember == null)
            {
                return ApiResponse<ReleaseDto>.Fail("Player does not belong to this team's squad.");
            }

            var release = new PlayerRelease
            {
                SeasonId = request.SeasonId,
                TeamId = request.TeamId,
                PlayerId = request.PlayerId,
                ReleaseReason = request.ReleaseReason,
                Status = ReleaseStatus.Pending
            };

            await _unitOfWork.PlayerReleases.AddAsync(release);
            await _unitOfWork.SaveChangesAsync();

            return ApiResponse<ReleaseDto>.Ok(_mapper.Map<ReleaseDto>(release), "Release request created.");
        }

        public async Task<ApiResponse<ReleaseDto>> ApproveReleaseAsync(ApproveReleaseDto request)
        {
            var release = (await _unitOfWork.PlayerReleases.GetAsync(
                r => r.Id == request.ReleaseId,
                includes: new List<System.Linq.Expressions.Expression<Func<PlayerRelease, object>>>
                {
                    r => r.Player,
                    r => r.Team,
                    r => r.Season
                }
            )).FirstOrDefault();

            if (release == null)
            {
                return ApiResponse<ReleaseDto>.Fail("Release request not found.");
            }

            release.Status = request.IsApproved ? ReleaseStatus.Approved : ReleaseStatus.Rejected;
            release.ApprovedBy = _currentUserService.Username ?? "Admin";
            release.ApprovedAt = DateTime.UtcNow;

            if (request.IsApproved)
            {
                var squadMember = (await _unitOfWork.TeamSquads.GetAsync(
                    s => s.TeamId == release.TeamId && s.PlayerId == release.PlayerId && s.SeasonId == release.SeasonId
                )).FirstOrDefault();

                if (squadMember != null)
                {
                    await _unitOfWork.TeamSquads.DeleteAsync(squadMember);
                }
            }

            await _unitOfWork.PlayerReleases.UpdateAsync(release);
            await _unitOfWork.SaveChangesAsync();

            return ApiResponse<ReleaseDto>.Ok(_mapper.Map<ReleaseDto>(release), "Release processed successfully.");
        }
    }
}
