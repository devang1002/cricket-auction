using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using AutoMapper;
using Microsoft.EntityFrameworkCore;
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

        public PlayerService(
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

        public async Task<ApiResponse<PagedResponse<PlayerDto>>> GetPlayersAsync(PaginationParams pagination, PlayerType? playerType = null, bool? isOverseas = null, string? country = null)
        {
            var paged = await _unitOfWork.Players.GetPagedAsync(
                pagination,
                predicate: p => !p.IsDeleted &&
                                (!playerType.HasValue || p.PlayerType == playerType.Value) &&
                                (!isOverseas.HasValue || p.IsOverseas == isOverseas.Value) &&
                                (string.IsNullOrEmpty(country) || p.Country == country) &&
                                (string.IsNullOrEmpty(pagination.SearchTerm) ||
                                 p.FirstName.Contains(pagination.SearchTerm) ||
                                 p.LastName.Contains(pagination.SearchTerm) ||
                                 p.DisplayName.Contains(pagination.SearchTerm) ||
                                 p.Country.Contains(pagination.SearchTerm)),
                orderBy: q => q.OrderBy(p => p.DisplayName),
                includes: new List<System.Linq.Expressions.Expression<Func<Player, object>>>
                {
                    p => p.CareerStats!,
                    p => p.AuctionResults,
                    p => p.SquadHistories
                }
            );

            var dtos = _mapper.Map<List<PlayerDto>>(paged.Items);
            return ApiResponse<PagedResponse<PlayerDto>>.Ok(new PagedResponse<PlayerDto>(dtos, paged.TotalRecords, pagination.PageNumber, pagination.PageSize));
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
            player.DateOfBirth = request.DateOfBirth;
            player.Nationality = request.Nationality;
            player.Country = request.Country;
            player.IsOverseas = request.IsOverseas;
            player.PlayerType = request.PlayerType;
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
            var exists = await _unitOfWork.PlayerRegistrations.AnyAsync(r => r.AuctionId == request.AuctionId && r.PlayerId == request.PlayerId);
            if (exists)
            {
                return ApiResponse<PlayerRegistrationDto>.Fail("Player is already registered for this auction.");
            }

            var category = await _unitOfWork.PlayerCategories.GetByIdAsync(request.CategoryId);
            if (category == null)
            {
                return ApiResponse<PlayerRegistrationDto>.Fail("Category not found.");
            }

            var basePrice = request.CustomBasePrice ?? category.DefaultBasePrice;

            var reg = new PlayerRegistration
            {
                AuctionId = request.AuctionId,
                PlayerId = request.PlayerId,
                CategoryId = request.CategoryId,
                BasePrice = basePrice,
                JerseyNumber = request.JerseyNumber,
                SetNumber = request.SetNumber,
                RegistrationStatus = RegistrationStatus.Pending,
                AuctionStatus = PlayerAuctionStatus.Pending
            };

            await _unitOfWork.PlayerRegistrations.AddAsync(reg);
            await _unitOfWork.SaveChangesAsync();

            await _auditService.LogActionAsync("PLAYER_REGISTERED", "Players", "PlayerRegistration", reg.Id.ToString(), null, $"Player ID {request.PlayerId} registered for auction ID {request.AuctionId}");

            return ApiResponse<PlayerRegistrationDto>.Ok(_mapper.Map<PlayerRegistrationDto>(reg), "Player registered successfully. Awaiting approval.");
        }

        public async Task<ApiResponse> BulkRegisterPlayersAsync(BulkRegisterPlayersDto request)
        {
            var category = await _unitOfWork.PlayerCategories.GetByIdAsync(request.CategoryId);
            if (category == null)
            {
                return ApiResponse.Fail("Category not found.");
            }

            var basePrice = request.CustomBasePrice ?? category.DefaultBasePrice;
            var newRegs = new List<PlayerRegistration>();

            foreach (var pid in request.PlayerIds)
            {
                var exists = await _unitOfWork.PlayerRegistrations.AnyAsync(r => r.AuctionId == request.AuctionId && r.PlayerId == pid);
                if (!exists)
                {
                    newRegs.Add(new PlayerRegistration
                    {
                        AuctionId = request.AuctionId,
                        PlayerId = pid,
                        CategoryId = request.CategoryId,
                        BasePrice = basePrice,
                        SetNumber = request.SetNumber,
                        RegistrationStatus = RegistrationStatus.Approved,
                        AuctionStatus = PlayerAuctionStatus.Queued,
                        ApprovedBy = _currentUserService.Username ?? "Admin",
                        ApprovedAt = DateTime.UtcNow
                    });
                }
            }

            await _unitOfWork.PlayerRegistrations.AddRangeAsync(newRegs);
            await _unitOfWork.SaveChangesAsync();

            return ApiResponse.Ok($"Bulk registered {newRegs.Count} players successfully.");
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

            if (request.FinalBasePrice.HasValue && request.FinalBasePrice.Value > 0)
            {
                reg.BasePrice = request.FinalBasePrice.Value;
            }

            if (request.SetNumber.HasValue)
            {
                reg.SetNumber = request.SetNumber.Value;
            }

            await _unitOfWork.PlayerRegistrations.UpdateAsync(reg);

            // Add to queue if approved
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
            }

            await _unitOfWork.SaveChangesAsync();

            await _auditService.LogActionAsync(request.IsApproved ? "REGISTRATION_APPROVED" : "REGISTRATION_REJECTED", "Players", "PlayerRegistration", reg.Id.ToString(), null, $"Registration for {reg.Player?.DisplayName} {reg.RegistrationStatus}");

            return ApiResponse<PlayerRegistrationDto>.Ok(_mapper.Map<PlayerRegistrationDto>(reg), $"Registration {(request.IsApproved ? "approved" : "rejected")} successfully.");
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
