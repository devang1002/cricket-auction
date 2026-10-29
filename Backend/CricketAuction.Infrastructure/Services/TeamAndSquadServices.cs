using System;
using System.Collections.Generic;
using System.Linq;
using System.Linq.Expressions;
using System.Threading.Tasks;
using AutoMapper;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using CricketAuction.Application.Common;
using CricketAuction.Application.DTOs.Player;
using CricketAuction.Application.DTOs.Team;
using CricketAuction.Application.Interfaces.Repositories;
using CricketAuction.Application.Interfaces.Services;
using CricketAuction.Domain.Entities;
using CricketAuction.Domain.Enums;

namespace CricketAuction.Infrastructure.Services
{
    public class TeamService : ITeamService
    {
        private readonly IUnitOfWork _unitOfWork;
        private readonly IMapper _mapper;
        private readonly IAuditService _auditService;
        private readonly Microsoft.Extensions.Caching.Memory.IMemoryCache? _cache;

        public TeamService(IUnitOfWork unitOfWork, IMapper mapper, IAuditService auditService, Microsoft.Extensions.Caching.Memory.IMemoryCache? cache = null)
        {
            _unitOfWork = unitOfWork;
            _mapper = mapper;
            _auditService = auditService;
            _cache = cache;
        }

        public async Task<ApiResponse<PagedResponse<TeamDto>>> GetTeamsAsync(PaginationParams pagination, int? seasonId = null)
        {
            string cacheKey = $"auction_teams_{pagination.PageNumber}_{pagination.PageSize}_{pagination.SearchTerm}_{seasonId}";
            if (_cache != null && _cache.TryGetValue(cacheKey, out ApiResponse<PagedResponse<TeamDto>>? cachedRes) && cachedRes != null)
            {
                return cachedRes;
            }
            var paged = await _unitOfWork.Teams.GetPagedAsync(
                pagination,
                predicate: t => !t.IsDeleted &&
                                (!seasonId.HasValue || t.SeasonId == seasonId.Value) &&
                                (string.IsNullOrEmpty(pagination.SearchTerm) ||
                                 t.TeamName.Contains(pagination.SearchTerm) ||
                                 t.ShortCode.Contains(pagination.SearchTerm) ||
                                 t.HomeCity.Contains(pagination.SearchTerm)),
                orderBy: q => q.OrderBy(t => t.TeamName),
                includes: new List<System.Linq.Expressions.Expression<Func<Team, object>>>
                {
                    t => t.Season
                }
            );

            var teamIds = paged.Items.Select(t => t.Id).ToList();
            var squads = teamIds.Count > 0
                ? await _unitOfWork.TeamSquads.GetAsync(ts => teamIds.Contains(ts.TeamId))
                : new List<TeamSquad>();

            var dtos = _mapper.Map<List<TeamDto>>(paged.Items);
            var squadGroup = squads.GroupBy(s => s.TeamId).ToDictionary(g => g.Key, g => g.ToList());

            foreach (var dto in dtos)
            {
                if (squadGroup.TryGetValue(dto.Id, out var members))
                {
                    dto.TotalSquadCount = members.Count;
                    dto.RetainedCount = members.Count(m => m.IsRetained);
                    if (members.Count > 0)
                    {
                        dto.AveragePlayerCost = members.Average(m => m.BoughtPrice);
                        dto.HighestPurchase = members.Max(m => m.BoughtPrice);
                        dto.LowestPurchase = members.Min(m => m.BoughtPrice);
                    }
                }
            }

            var response = ApiResponse<PagedResponse<TeamDto>>.Ok(new PagedResponse<TeamDto>(dtos, paged.TotalRecords, pagination.PageNumber, pagination.PageSize));
            _cache?.Set(cacheKey, response, TimeSpan.FromSeconds(30));
            return response;
        }

        public async Task<ApiResponse<TeamDto>> GetTeamByIdAsync(int id)
        {
            var teams = await _unitOfWork.Teams.GetAsync(
                t => t.Id == id && !t.IsDeleted,
                includes: new List<System.Linq.Expressions.Expression<Func<Team, object>>>
                {
                    t => t.Season,
                    t => t.SquadMembers
                }
            );
            var team = teams.FirstOrDefault();

            if (team == null)
            {
                return ApiResponse<TeamDto>.Fail("Team not found.");
            }

            return ApiResponse<TeamDto>.Ok(_mapper.Map<TeamDto>(team));
        }

        public async Task<ApiResponse<TeamDto>> CreateTeamAsync(CreateTeamDto request)
        {
            var codeExists = await _unitOfWork.Teams.AnyAsync(t => t.SeasonId == request.SeasonId && t.ShortCode == request.ShortCode);
            if (codeExists)
            {
                return ApiResponse<TeamDto>.Fail("Team short code already exists in this season.");
            }

            var team = _mapper.Map<Team>(request);
            team.CurrentPurse = team.InitialPurse;
            team.Status = true;

            await _unitOfWork.Teams.AddAsync(team);
            await _unitOfWork.SaveChangesAsync();

            // Record initial purse allocation transaction
            var initialTx = new TeamPurseTransaction
            {
                TeamId = team.Id,
                TransactionType = TransactionType.InitialAllocation,
                Amount = team.InitialPurse,
                BalanceBefore = 0,
                BalanceAfter = team.InitialPurse,
                Description = $"Initial Purse Allocation: ₹{(team.InitialPurse / 10000000m):F2} Cr"
            };
            await _unitOfWork.TeamPurseTransactions.AddAsync(initialTx);
            await _unitOfWork.SaveChangesAsync();

            await _auditService.LogActionAsync("TEAM_CREATED", "Teams", "Team", team.Id.ToString(), null, $"Team '{team.TeamName}' created with initial purse of ₹{(team.InitialPurse / 10000000m):F2} Cr");

            return await GetTeamByIdAsync(team.Id);
        }

        public async Task<ApiResponse<TeamDto>> UpdateTeamAsync(int id, UpdateTeamDto request)
        {
            var team = await _unitOfWork.Teams.GetByIdAsync(id);
            if (team == null)
            {
                return ApiResponse<TeamDto>.Fail("Team not found.");
            }

            team.TeamName = request.TeamName;
            team.ShortCode = request.ShortCode;
            team.Logo = request.Logo;
            team.PrimaryColor = request.PrimaryColor;
            team.SecondaryColor = request.SecondaryColor;
            team.OwnerName = request.OwnerName;
            team.ManagerName = request.ManagerName;
            team.HomeCity = request.HomeCity;
            team.MaxSquadSize = request.MaxSquadSize;
            team.MinSquadSize = request.MinSquadSize;
            team.MaxForeignPlayers = request.MaxForeignPlayers;
            team.MaxDomesticPlayers = request.MaxDomesticPlayers;
            team.Status = request.Status;

            await _unitOfWork.Teams.UpdateAsync(team);
            await _unitOfWork.SaveChangesAsync();

            await _auditService.LogActionAsync("TEAM_UPDATED", "Teams", "Team", team.Id.ToString(), null, $"Team '{team.TeamName}' updated");

            return await GetTeamByIdAsync(team.Id);
        }

        public async Task<ApiResponse> DeleteTeamAsync(int id)
        {
            var team = await _unitOfWork.Teams.GetByIdAsync(id);
            if (team == null)
            {
                return ApiResponse.Fail("Team not found.");
            }

            team.IsDeleted = true;
            await _unitOfWork.Teams.UpdateAsync(team);
            await _unitOfWork.SaveChangesAsync();

            await _auditService.LogActionAsync("TEAM_DELETED", "Teams", "Team", team.Id.ToString(), null, $"Team '{team.TeamName}' deleted");

            return ApiResponse.Ok("Team deleted successfully.");
        }

        public async Task<ApiResponse<TeamDashboardDto>> GetTeamDashboardAsync(int teamId, int? seasonId = null)
        {
            var teams = await _unitOfWork.Teams.GetAsync(
                t => t.Id == teamId && !t.IsDeleted,
                includes: new List<System.Linq.Expressions.Expression<Func<Team, object>>>
                {
                    t => t.Season,
                    t => t.SquadMembers
                }
            );
            var team = teams.FirstOrDefault();

            if (team == null)
            {
                return ApiResponse<TeamDashboardDto>.Fail("Team not found.");
            }

            // Fetch Squad
            var squad = await _unitOfWork.TeamSquads.GetAsync(
                s => s.TeamId == teamId && (!seasonId.HasValue || s.SeasonId == seasonId.Value),
                includes: new List<System.Linq.Expressions.Expression<Func<TeamSquad, object>>>
                {
                    s => s.Player,
                    s => s.Team
                }
            );

            // Fetch Recent Transactions
            var txs = await _unitOfWork.TeamPurseTransactions.GetAsync(
                t => t.TeamId == teamId,
                orderBy: q => q.OrderByDescending(t => t.CreatedAt),
                includes: new List<System.Linq.Expressions.Expression<Func<TeamPurseTransaction, object>>>
                {
                    t => t.Player!,
                    t => t.Auction!
                }
            );

            var squadDtos = _mapper.Map<List<TeamSquadMemberDto>>(squad);
            var txDtos = _mapper.Map<List<PurseTransactionDto>>(txs.Take(10).ToList());

            var dashboard = new TeamDashboardDto
            {
                Team = _mapper.Map<TeamDto>(team),
                Squad = squadDtos,
                RecentTransactions = txDtos,
                BatsmenCount = squad.Count(s => s.Player.PlayerType == PlayerType.Batsman),
                BowlersCount = squad.Count(s => s.Player.PlayerType == PlayerType.Bowler),
                AllRoundersCount = squad.Count(s => s.Player.PlayerType == PlayerType.AllRounder),
                WicketKeepersCount = squad.Count(s => s.Player.PlayerType == PlayerType.WicketKeeper),
                MaxAllowedNextBid = team.CurrentPurse,
                IsPurseLow = team.CurrentPurse < 50000000 // < 5 Cr
            };

            return ApiResponse<TeamDashboardDto>.Ok(dashboard);
        }

        public async Task<ApiResponse<TeamDto>> PublicRegisterFranchiseAsync(PublicRegisterFranchiseDto request)
        {
            var season = await _unitOfWork.Seasons.GetByIdAsync(request.SeasonId);
            if (season == null || season.IsDeleted)
            {
                return ApiResponse<TeamDto>.Fail("Selected tournament season was not found.");
            }

            if (season.Status == SeasonStatus.Completed || season.Status == SeasonStatus.Archived)
            {
                return ApiResponse<TeamDto>.Fail("This tournament season is completed or archived. Franchise registration is closed.");
            }

            var now = DateTime.UtcNow;
            if (season.RegistrationStartDate.HasValue && now < season.RegistrationStartDate.Value)
            {
                return ApiResponse<TeamDto>.Fail($"Franchise registration has not opened yet. Registration begins on {season.RegistrationStartDate.Value:dd/MM/yyyy}.");
            }

            if (season.RegistrationEndDate.HasValue && now > season.RegistrationEndDate.Value)
            {
                return ApiResponse<TeamDto>.Fail($"Franchise registration is closed for this tournament. The registration deadline was {season.RegistrationEndDate.Value:dd/MM/yyyy}.");
            }

            var nameExists = await _unitOfWork.Teams.AnyAsync(t => t.SeasonId == request.SeasonId && !t.IsDeleted && t.TeamName.ToLower() == request.TeamName.Trim().ToLower());
            if (nameExists)
            {
                return ApiResponse<TeamDto>.Fail($"A franchise with the name '{request.TeamName}' is already registered for this tournament.");
            }

            var codeExists = await _unitOfWork.Teams.AnyAsync(t => t.SeasonId == request.SeasonId && !t.IsDeleted && t.ShortCode.ToUpper() == request.ShortCode.Trim().ToUpper());
            if (codeExists)
            {
                return ApiResponse<TeamDto>.Fail("Team short code is already taken for this league/season.");
            }

            var team = new Team
            {
                SeasonId = request.SeasonId,
                TeamName = request.TeamName,
                ShortCode = request.ShortCode.ToUpper(),
                Logo = string.IsNullOrWhiteSpace(request.Logo) ? "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=150" : request.Logo,
                PrimaryColor = string.IsNullOrWhiteSpace(request.PrimaryColor) ? "#1E40AF" : request.PrimaryColor,
                SecondaryColor = string.IsNullOrWhiteSpace(request.SecondaryColor) ? "#F59E0B" : request.SecondaryColor,
                OwnerName = request.OwnerName,
                ManagerName = string.IsNullOrWhiteSpace(request.ManagerName) ? request.OwnerName : request.ManagerName,
                HomeCity = request.HomeCity,
                InitialPurse = request.RequestedPurse > 0 ? request.RequestedPurse : 1000000000,
                CurrentPurse = request.RequestedPurse > 0 ? request.RequestedPurse : 1000000000,
                MaxSquadSize = 25,
                MinSquadSize = 18,
                MaxForeignPlayers = 8,
                MaxDomesticPlayers = 17,
                Status = false // Requires Admin Approval
            };

            await _unitOfWork.Teams.AddAsync(team);
            await _unitOfWork.SaveChangesAsync();

            // Create or update Franchise Manager User with manual password
            if (!string.IsNullOrWhiteSpace(request.Password) && !string.IsNullOrWhiteSpace(request.OwnerEmail))
            {
                var existingUser = (await _unitOfWork.Users.GetAsync(u => u.Email == request.OwnerEmail.Trim())).FirstOrDefault();
                if (existingUser == null)
                {
                    var username = request.OwnerEmail.Split('@')[0].ToLower();
                    var baseUsername = username;
                    int suffix = 1;
                    while (await _unitOfWork.Users.AnyAsync(u => u.Username == username))
                    {
                        username = $"{baseUsername}{suffix++}";
                    }

                    var roles = await _unitOfWork.Roles.GetAsync(r => r.Name == "TeamManager");
                    var teamManagerRole = roles.FirstOrDefault();

                    var user = new User
                    {
                        Username = username,
                        Email = request.OwnerEmail.Trim(),
                        PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),
                        FullName = request.OwnerName,
                        PhoneNumber = request.OwnerPhone,
                        RoleType = UserRoleType.TeamManager,
                        RoleId = teamManagerRole?.Id,
                        TeamId = team.Id,
                        IsActive = true
                    };
                    await _unitOfWork.Users.AddAsync(user);
                    await _unitOfWork.SaveChangesAsync();
                }
                else
                {
                    existingUser.TeamId = team.Id;
                    if (!string.IsNullOrWhiteSpace(request.Password))
                    {
                        existingUser.PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password);
                    }
                    existingUser.RoleType = UserRoleType.TeamManager;
                    await _unitOfWork.Users.UpdateAsync(existingUser);
                    await _unitOfWork.SaveChangesAsync();
                }
            }

            await _auditService.LogActionAsync("FRANCHISE_APPLIED", "Franchises", "Team", team.Id.ToString(), null, $"Public Franchise registration application received for '{team.TeamName}' (Owner: {request.OwnerName}, Email: {request.OwnerEmail})");

            return ApiResponse<TeamDto>.Ok(_mapper.Map<TeamDto>(team), "Franchise registration application submitted successfully! You can log in using your email and the password you set.");
        }

        public async Task<ApiResponse<TeamDto>> ApproveFranchiseAsync(int teamId, ApproveFranchiseDto request)
        {
            var team = await _unitOfWork.Teams.GetByIdAsync(teamId);
            if (team == null)
            {
                return ApiResponse<TeamDto>.Fail("Franchise / Team not found.");
            }

            team.Status = request.IsApproved;
            if (request.ApprovedPurse > 0)
            {
                team.InitialPurse = request.ApprovedPurse;
                team.CurrentPurse = request.ApprovedPurse;
            }
            if (request.MaxSquadSize > 0) team.MaxSquadSize = request.MaxSquadSize;
            if (request.MinSquadSize > 0) team.MinSquadSize = request.MinSquadSize;
            if (request.MaxForeignPlayers > 0) team.MaxForeignPlayers = request.MaxForeignPlayers;

            await _unitOfWork.Teams.UpdateAsync(team);

            // Record initial purse allocation transaction if not exists
            var existingTx = await _unitOfWork.TeamPurseTransactions.AnyAsync(tx => tx.TeamId == team.Id && tx.TransactionType == TransactionType.InitialAllocation);
            if (!existingTx && request.IsApproved)
            {
                var initialTx = new TeamPurseTransaction
                {
                    TeamId = team.Id,
                    TransactionType = TransactionType.InitialAllocation,
                    Amount = team.InitialPurse,
                    BalanceBefore = 0,
                    BalanceAfter = team.InitialPurse,
                    Description = $"Initial Franchise Purse Allocation: ₹{(team.InitialPurse / 10000000m):F2} Cr"
                };
                await _unitOfWork.TeamPurseTransactions.AddAsync(initialTx);
            }

            await _unitOfWork.SaveChangesAsync();

            await _auditService.LogActionAsync("FRANCHISE_APPROVED", "Franchises", "Team", team.Id.ToString(), null, $"Franchise '{team.TeamName}' approval status set to {request.IsApproved} with purse ₹{(team.InitialPurse / 10000000m):F2} Cr");

            return await GetTeamByIdAsync(team.Id);
        }
    }

    public class SquadService : ISquadService
    {
        private readonly IUnitOfWork _unitOfWork;
        private readonly IMapper _mapper;
        private readonly IAuditService _auditService;
        private readonly ICurrentUserService _currentUserService;

        public SquadService(IUnitOfWork unitOfWork, IMapper mapper, IAuditService auditService, ICurrentUserService currentUserService)
        {
            _unitOfWork = unitOfWork;
            _mapper = mapper;
            _auditService = auditService;
            _currentUserService = currentUserService;
        }

        public async Task<ApiResponse<List<TeamSquadMemberDto>>> GetTeamSquadAsync(int teamId, int? seasonId = null)
        {
            var squad = await _unitOfWork.TeamSquads.GetAsync(
                s => s.TeamId == teamId && (!seasonId.HasValue || s.SeasonId == seasonId.Value),
                orderBy: q => q.OrderBy(s => s.Player.PlayerType).ThenByDescending(s => s.BoughtPrice),
                includes: new List<Expression<Func<TeamSquad, object>>>
                {
                    s => s.Player,
                    s => s.Team
                }
            );

            return ApiResponse<List<TeamSquadMemberDto>>.Ok(_mapper.Map<List<TeamSquadMemberDto>>(squad));
        }

        public async Task<ApiResponse> AssignSquadRolesAsync(AssignSquadRolesDto request)
        {
            if (_currentUserService.RoleType == UserRoleType.TeamManager && _currentUserService.TeamId.HasValue && _currentUserService.TeamId.Value != request.TeamId)
            {
                return ApiResponse.Fail("Access Denied: Franchises can only manage their own squad leadership.");
            }

            var squad = await _unitOfWork.TeamSquads.GetAsync(s => s.TeamId == request.TeamId);

            if (request.CaptainPlayerId.HasValue && !squad.Any(s => s.PlayerId == request.CaptainPlayerId.Value))
            {
                return ApiResponse.Fail("Designated Captain does not belong to the squad.");
            }

            if (request.ViceCaptainPlayerId.HasValue && !squad.Any(s => s.PlayerId == request.ViceCaptainPlayerId.Value))
            {
                return ApiResponse.Fail("Designated Vice Captain does not belong to the squad.");
            }

            foreach (var member in squad)
            {
                member.IsCaptain = request.CaptainPlayerId.HasValue && member.PlayerId == request.CaptainPlayerId.Value;
                member.IsViceCaptain = request.ViceCaptainPlayerId.HasValue && member.PlayerId == request.ViceCaptainPlayerId.Value;
                await _unitOfWork.TeamSquads.UpdateAsync(member);
            }

            await _unitOfWork.SaveChangesAsync();
            await _auditService.LogActionAsync("SQUAD_ROLES_ASSIGNED", "Teams", "TeamSquad", request.TeamId.ToString(), null, "Updated Captain and Vice Captain assignments");

            return ApiResponse.Ok("Captain and Vice Captain assigned successfully.");
        }

        public async Task<ApiResponse> RemoveSquadMemberAsync(int teamSquadId)
        {
            var member = await _unitOfWork.TeamSquads.GetByIdAsync(teamSquadId);
            if (member == null)
            {
                return ApiResponse.Fail("Squad member not found.");
            }

            if (_currentUserService.RoleType == UserRoleType.TeamManager && _currentUserService.TeamId.HasValue && _currentUserService.TeamId.Value != member.TeamId)
            {
                return ApiResponse.Fail("Access Denied: Franchises can only manage their own squad.");
            }

            // Refund purse if player had bought price
            if (member.BoughtPrice > 0)
            {
                var team = await _unitOfWork.Teams.GetByIdAsync(member.TeamId);
                if (team != null)
                {
                    var balanceBefore = team.CurrentPurse;
                    team.CurrentPurse += member.BoughtPrice;
                    await _unitOfWork.Teams.UpdateAsync(team);

                    await _unitOfWork.TeamPurseTransactions.AddAsync(new TeamPurseTransaction
                    {
                        TeamId = team.Id,
                        PlayerId = member.PlayerId,
                        TransactionType = TransactionType.Refund,
                        Amount = member.BoughtPrice,
                        BalanceBefore = balanceBefore,
                        BalanceAfter = team.CurrentPurse,
                        Description = $"Purse refund for released squad member (₹{(member.BoughtPrice / 10000000m):F2} Cr)"
                    });
                }
            }

            await _unitOfWork.TeamSquads.DeleteAsync(member);
            await _unitOfWork.SaveChangesAsync();

            return ApiResponse.Ok("Squad member removed and purse adjusted.");
        }

        public async Task<ApiResponse<TeamSquadMemberDto>> DirectAddPlayerToSquadAsync(DirectAddSquadPlayerDto request)
        {
            // 1. Permission check: TeamManager can only add to their own franchise
            if (_currentUserService.RoleType == UserRoleType.TeamManager && _currentUserService.TeamId.HasValue && _currentUserService.TeamId.Value != request.TeamId)
            {
                return ApiResponse<TeamSquadMemberDto>.Fail("Access Denied: You can only add players to your own franchise.");
            }

            var team = await _unitOfWork.Teams.GetByIdAsync(request.TeamId);
            if (team == null)
            {
                return ApiResponse<TeamSquadMemberDto>.Fail("Franchise not found.");
            }

            var player = await _unitOfWork.Players.GetByIdAsync(request.PlayerId);
            if (player == null)
            {
                return ApiResponse<TeamSquadMemberDto>.Fail("Player not found.");
            }

            // 2. CRITICAL CONSTRAINT:
            // "je player alredy done for any teame and franchice for per season and tournament not select for secound time"
            var isAlreadySignedToAnyTeam = await _unitOfWork.TeamSquads.AnyAsync(
                s => s.SeasonId == team.SeasonId && s.PlayerId == request.PlayerId
            );
            if (isAlreadySignedToAnyTeam)
            {
                var existingMember = (await _unitOfWork.TeamSquads.GetAsync(
                    s => s.SeasonId == team.SeasonId && s.PlayerId == request.PlayerId,
                    includes: new List<Expression<Func<TeamSquad, object>>> { s => s.Team }
                )).FirstOrDefault();

                var assignedTeamName = existingMember?.Team?.TeamName ?? "another franchise";
                return ApiResponse<TeamSquadMemberDto>.Fail($"Player '{player.DisplayName}' is already signed with {assignedTeamName} for this season/tournament. A player cannot be selected for a second team.");
            }

            // 3. Squad size & overseas limits
            var currentSquad = await _unitOfWork.TeamSquads.GetAsync(
                s => s.TeamId == request.TeamId && s.SeasonId == team.SeasonId,
                includes: new List<Expression<Func<TeamSquad, object>>> { s => s.Player }
            );

            if (currentSquad.Count >= team.MaxSquadSize)
            {
                return ApiResponse<TeamSquadMemberDto>.Fail($"Squad limit reached ({team.MaxSquadSize} players maximum).");
            }

            if (player.IsOverseas)
            {
                var overseasCount = currentSquad.Count(s => s.Player.IsOverseas);
                if (overseasCount >= team.MaxForeignPlayers)
                {
                    return ApiResponse<TeamSquadMemberDto>.Fail($"Overseas player limit reached ({team.MaxForeignPlayers} maximum allowed).");
                }
            }

            // 4. Purse check & deduction
            var price = request.BoughtPrice >= 0 ? request.BoughtPrice : 0;
            if (request.DeductFromPurse && price > 0)
            {
                if (team.CurrentPurse < price)
                {
                    return ApiResponse<TeamSquadMemberDto>.Fail($"Insufficient purse balance. Required: ₹{(price / 10000000m):F2} Cr, Available: ₹{(team.CurrentPurse / 10000000m):F2} Cr.");
                }

                var balanceBefore = team.CurrentPurse;
                team.CurrentPurse -= price;
                await _unitOfWork.Teams.UpdateAsync(team);

                await _unitOfWork.TeamPurseTransactions.AddAsync(new TeamPurseTransaction
                {
                    TeamId = team.Id,
                    PlayerId = player.Id,
                    TransactionType = TransactionType.PlayerPurchase,
                    Amount = price,
                    BalanceBefore = balanceBefore,
                    BalanceAfter = team.CurrentPurse,
                    Description = $"Direct signing of {player.DisplayName} without auction (₹{(price / 10000000m):F2} Cr)"
                });
            }

            // 5. Add to TeamSquad
            var squadMember = new TeamSquad
            {
                TeamId = team.Id,
                SeasonId = team.SeasonId,
                PlayerId = player.Id,
                AuctionId = null, // Direct add without auction
                BoughtPrice = price,
                IsRetained = false,
                JoinedAt = DateTime.UtcNow
            };
            await _unitOfWork.TeamSquads.AddAsync(squadMember);

            // 6. Update PlayerRegistration status for this season's auction if exists
            var registrations = await _unitOfWork.PlayerRegistrations.GetAsync(
                r => r.PlayerId == player.Id,
                includes: new List<Expression<Func<PlayerRegistration, object>>> { r => r.Auction }
            );
            foreach (var reg in registrations.Where(r => r.Auction != null && r.Auction.SeasonId == team.SeasonId))
            {
                reg.AuctionStatus = PlayerAuctionStatus.Sold;
                await _unitOfWork.PlayerRegistrations.UpdateAsync(reg);

                var queueItems = await _unitOfWork.AuctionQueues.GetAsync(
                    q => q.AuctionId == reg.AuctionId && q.PlayerId == player.Id
                );
                foreach (var qi in queueItems)
                {
                    qi.Status = PlayerAuctionStatus.Sold;
                    await _unitOfWork.AuctionQueues.UpdateAsync(qi);
                }
            }

            await _unitOfWork.SaveChangesAsync();

            // 7. Audit Log
            await _auditService.LogActionAsync(
                "DIRECT_PLAYER_SIGNED",
                "Teams",
                "TeamSquad",
                squadMember.Id.ToString(),
                null,
                $"{player.DisplayName} directly signed to {team.TeamName} for ₹{(price / 10000000m):F2} Cr without auction"
            );

            squadMember.Player = player;
            squadMember.Team = team;
            var resultDto = _mapper.Map<TeamSquadMemberDto>(squadMember);
            return ApiResponse<TeamSquadMemberDto>.Ok(resultDto, $"{player.DisplayName} signed to {team.TeamName} squad successfully!");
        }

        public async Task<ApiResponse<List<PlayerDto>>> GetAvailablePlayersForTeamAsync(int teamId, string? search = null)
        {
            var team = await _unitOfWork.Teams.GetByIdAsync(teamId);
            if (team == null) return ApiResponse<List<PlayerDto>>.Fail("Franchise not found.");

            // Exclude all players already signed to ANY team in this season
            var takenPlayerIds = (await _unitOfWork.TeamSquads.GetAsync(s => s.SeasonId == team.SeasonId))
                .Select(s => s.PlayerId)
                .Distinct()
                .ToHashSet();

            var searchLower = search?.Trim().ToLower();

            var players = await _unitOfWork.Players.GetAsync(
                p => p.IsActive && !takenPlayerIds.Contains(p.Id) &&
                     (string.IsNullOrEmpty(searchLower) ||
                      p.FirstName.ToLower().Contains(searchLower) ||
                      p.LastName.ToLower().Contains(searchLower) ||
                      p.DisplayName.ToLower().Contains(searchLower) ||
                      p.Country.ToLower().Contains(searchLower)),
                orderBy: q => q.OrderBy(p => p.DisplayName)
            );

            var candidatePlayers = players.Take(60).ToList();
            return ApiResponse<List<PlayerDto>>.Ok(_mapper.Map<List<PlayerDto>>(candidatePlayers));
        }
    }

    public class PurseService : IPurseService
    {
        private readonly IUnitOfWork _unitOfWork;
        private readonly IMapper _mapper;
        private readonly IAuditService _auditService;
        private readonly IAuctionBroadcaster _broadcaster;

        public PurseService(IUnitOfWork unitOfWork, IMapper mapper, IAuditService auditService, IAuctionBroadcaster broadcaster)
        {
            _unitOfWork = unitOfWork;
            _mapper = mapper;
            _auditService = auditService;
            _broadcaster = broadcaster;
        }

        public async Task<ApiResponse<PagedResponse<PurseTransactionDto>>> GetPurseTransactionsAsync(PaginationParams pagination, int? teamId = null, int? auctionId = null)
        {
            var paged = await _unitOfWork.TeamPurseTransactions.GetPagedAsync(
                pagination,
                predicate: t => (!teamId.HasValue || t.TeamId == teamId.Value) &&
                                (!auctionId.HasValue || t.AuctionId == auctionId.Value),
                orderBy: q => q.OrderByDescending(t => t.CreatedAt),
                includes: new List<System.Linq.Expressions.Expression<Func<TeamPurseTransaction, object>>>
                {
                    t => t.Team,
                    t => t.Player!,
                    t => t.Auction!
                }
            );

            var dtos = _mapper.Map<List<PurseTransactionDto>>(paged.Items);
            return ApiResponse<PagedResponse<PurseTransactionDto>>.Ok(new PagedResponse<PurseTransactionDto>(dtos, paged.TotalRecords, pagination.PageNumber, pagination.PageSize));
        }

        public async Task<ApiResponse<PurseTransactionDto>> AdjustPurseAsync(AdjustPurseDto request)
        {
            var team = await _unitOfWork.Teams.GetByIdAsync(request.TeamId);
            if (team == null)
            {
                return ApiResponse<PurseTransactionDto>.Fail("Team not found.");
            }

            var balanceBefore = team.CurrentPurse;
            var balanceAfter = balanceBefore + request.Amount;

            if (balanceAfter < 0)
            {
                return ApiResponse<PurseTransactionDto>.Fail("Adjustment would result in a negative purse balance.");
            }

            team.CurrentPurse = balanceAfter;
            await _unitOfWork.Teams.UpdateAsync(team);

            var tx = new TeamPurseTransaction
            {
                TeamId = request.TeamId,
                AuctionId = request.AuctionId,
                TransactionType = request.TransactionType,
                Amount = Math.Abs(request.Amount),
                BalanceBefore = balanceBefore,
                BalanceAfter = balanceAfter,
                Description = request.Reason
            };

            await _unitOfWork.TeamPurseTransactions.AddAsync(tx);
            await _unitOfWork.SaveChangesAsync();

            await _auditService.LogActionAsync("PURSE_ADJUSTED", "Teams", "Team", team.Id.ToString(), balanceBefore.ToString(), balanceAfter.ToString());
            await _broadcaster.BroadcastPurseUpdatedAsync(team.Id, _mapper.Map<TeamDto>(team));

            return ApiResponse<PurseTransactionDto>.Ok(_mapper.Map<PurseTransactionDto>(tx), "Purse adjusted successfully.");
        }
    }
}
