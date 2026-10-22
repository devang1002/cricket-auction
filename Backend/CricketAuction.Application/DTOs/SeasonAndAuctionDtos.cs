using System;
using System.Collections.Generic;
using CricketAuction.Domain.Enums;

namespace CricketAuction.Application.DTOs.SeasonAndAuction
{
    public class SeasonDto
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Code { get; set; } = string.Empty;
        public string? Description { get; set; }
        public DateTime StartDate { get; set; }
        public DateTime EndDate { get; set; }
        public DateTime? RegistrationStartDate { get; set; }
        public DateTime? RegistrationEndDate { get; set; }
        public decimal FranchiseRegistrationFee { get; set; } = 0;
        public decimal FranchiseDefaultPurse { get; set; } = 1000000000;
        public SeasonStatus Status { get; set; }
        public int TeamsCount { get; set; }
        public int AuctionsCount { get; set; }
        public DateTime CreatedAt { get; set; }
        public string? CreatedBy { get; set; }
    }

    public class CreateSeasonDto
    {
        public string Name { get; set; } = string.Empty;
        public string Code { get; set; } = string.Empty;
        public string? Description { get; set; }
        public DateTime StartDate { get; set; }
        public DateTime EndDate { get; set; }
        public DateTime? RegistrationStartDate { get; set; }
        public DateTime? RegistrationEndDate { get; set; }
        public decimal FranchiseRegistrationFee { get; set; } = 0;
        public decimal FranchiseDefaultPurse { get; set; } = 1000000000;
        public SeasonStatus Status { get; set; } = SeasonStatus.Draft;
        public string? CreatedBy { get; set; }
    }

    public class UpdateSeasonDto
    {
        public string Name { get; set; } = string.Empty;
        public string Code { get; set; } = string.Empty;
        public string? Description { get; set; }
        public DateTime StartDate { get; set; }
        public DateTime EndDate { get; set; }
        public DateTime? RegistrationStartDate { get; set; }
        public DateTime? RegistrationEndDate { get; set; }
        public decimal FranchiseRegistrationFee { get; set; } = 0;
        public decimal FranchiseDefaultPurse { get; set; } = 1000000000;
        public SeasonStatus Status { get; set; }
    }

    public class AuctionDto
    {
        public int Id { get; set; }
        public int SeasonId { get; set; }
        public string SeasonName { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public AuctionType AuctionType { get; set; }
        public DateTime StartDate { get; set; }
        public TimeSpan? StartTime { get; set; }
        public TimeSpan? EndTime { get; set; }
        public AuctionStatus Status { get; set; }
        public string? Description { get; set; }
        
        public int? CurrentPlayerId { get; set; }
        public string? CurrentPlayerName { get; set; }
        public decimal CurrentBid { get; set; }
        public int? CurrentWinningTeamId { get; set; }
        public string? CurrentWinningTeamName { get; set; }
        public int BidTimerSeconds { get; set; }
        public int RemainingTimerSeconds { get; set; }
        public bool IsTimerPaused { get; set; }
        public int CurrentRound { get; set; }
        
        public int RegisteredPlayersCount { get; set; }
        public int SoldPlayersCount { get; set; }
        public int UnsoldPlayersCount { get; set; }
        public decimal TotalSpent { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class CreateAuctionDto
    {
        public int SeasonId { get; set; }
        public string Name { get; set; } = string.Empty;
        public AuctionType AuctionType { get; set; } = AuctionType.MegaAuction;
        public DateTime StartDate { get; set; }
        public TimeSpan? StartTime { get; set; }
        public TimeSpan? EndTime { get; set; }
        public string? Description { get; set; }
        public AuctionRuleDto? Rule { get; set; }
    }

    public class UpdateAuctionDto
    {
        public string Name { get; set; } = string.Empty;
        public AuctionType AuctionType { get; set; }
        public DateTime StartDate { get; set; }
        public TimeSpan? StartTime { get; set; }
        public TimeSpan? EndTime { get; set; }
        public AuctionStatus Status { get; set; }
        public string? Description { get; set; }
    }

    public class AuctionRuleDto
    {
        public int Id { get; set; }
        public int AuctionId { get; set; }
        public decimal DefaultTeamPurse { get; set; }
        public decimal MaxTeamPurse { get; set; }
        public int MinSquadSize { get; set; }
        public int MaxSquadSize { get; set; }
        public int MaxOverseasPlayers { get; set; }
        public int MinDomesticPlayers { get; set; }
        public int DefaultBidTimerSeconds { get; set; }
        public decimal LowPurseThreshold { get; set; }
        public decimal? MaxBidPerPlayer { get; set; }
        public bool AutoSellOnTimerExpiry { get; set; }
        public List<AuctionBidIncrementRuleDto> BidIncrementRules { get; set; } = new List<AuctionBidIncrementRuleDto>();
    }

    public class AuctionBidIncrementRuleDto
    {
        public int Id { get; set; }
        public decimal MinPrice { get; set; }
        public decimal MaxPrice { get; set; }
        public decimal IncrementAmount { get; set; }
    }

    public class AuctionQueueItemDto
    {
        public int Id { get; set; }
        public int AuctionId { get; set; }
        public int PlayerId { get; set; }
        public string PlayerName { get; set; } = string.Empty;
        public string? ProfileImage { get; set; }
        public PlayerType PlayerType { get; set; }
        public string Country { get; set; } = string.Empty;
        public bool IsOverseas { get; set; }
        public string CategoryName { get; set; } = string.Empty;
        public decimal BasePrice { get; set; }
        public int SetNumber { get; set; }
        public int OrderIndex { get; set; }
        public PlayerAuctionStatus Status { get; set; }
        public int RoundNumber { get; set; }
        public decimal? SoldPrice { get; set; }
        public string? WinningTeamName { get; set; }
        public string? WinningTeamLogo { get; set; }
    }

    public class ReorderQueueDto
    {
        public int AuctionId { get; set; }
        public List<QueueOrderItemDto> QueueOrders { get; set; } = new List<QueueOrderItemDto>();
    }

    public class QueueOrderItemDto
    {
        public int QueueId { get; set; }
        public int SetNumber { get; set; }
        public int OrderIndex { get; set; }
    }

    public class GenerateQueueRequestDto
    {
        public int AuctionId { get; set; }
        public bool OrderByCategorySequence { get; set; } = true;
        public bool GroupByRoleSets { get; set; } = true;
        public bool RandomizeWithinSets { get; set; } = false;
    }

    public class PublicActiveLeagueDto
    {
        public int SeasonId { get; set; }
        public int AuctionId { get; set; }
        public string LeagueName { get; set; } = string.Empty;
        public string SeasonCode { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public DateTime StartDate { get; set; }
        public DateTime? EndDate { get; set; }
        public DateTime? RegistrationStartDate { get; set; }
        public DateTime? RegistrationEndDate { get; set; }
        public string Status { get; set; } = string.Empty;
        public decimal RegistrationFee { get; set; } = 500;
        public decimal FranchiseRegistrationFee { get; set; } = 0;
        public decimal DefaultPurse { get; set; } = 1000000000;
        public decimal FranchiseDefaultPurse { get; set; } = 1000000000;
        public int RegisteredTeamsCount { get; set; }
        public int RegisteredPlayersCount { get; set; }
    }

    public class AuctionSyncRequestDto
    {
        public int AuctionId { get; set; }
        public string? TournamentName { get; set; }
        public string Format { get; set; } = "T20";
        public string CricketHeroesApiUrl { get; set; } = "http://localhost:5050";
    }

    public class AuctionSyncResponseDto
    {
        public bool Success { get; set; }
        public string Message { get; set; } = string.Empty;
        public int TournamentId { get; set; }
        public string TournamentName { get; set; } = string.Empty;
        public int TeamsSynced { get; set; }
        public int PlayersSynced { get; set; }
        public List<string> SyncedTeamNames { get; set; } = new List<string>();
        public DateTime SyncedAt { get; set; } = DateTime.UtcNow;
    }
}
