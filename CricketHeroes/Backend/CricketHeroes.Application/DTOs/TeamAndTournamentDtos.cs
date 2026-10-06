using System;
using System.Collections.Generic;

namespace CricketHeroes.Application.DTOs
{
    public class TeamDto
    {
        public int Id { get; set; }
        public string TeamName { get; set; } = string.Empty;
        public string ShortName { get; set; } = string.Empty;
        public int? CountryId { get; set; }
        public string? CountryName { get; set; }
        public string? CountryFlagImage { get; set; }
        public string? TeamLogo { get; set; }
        public string? BannerImage { get; set; }
        public string TeamType { get; set; } = "International"; // International, Domestic, Franchise
        public int? FoundedYear { get; set; }
        public string? Captain { get; set; }
        public string? Coach { get; set; }
        public string? HomeGround { get; set; }
        public string? Description { get; set; }
        public bool IsActive { get; set; }
        public int PlayersCount { get; set; }
        public int MatchesCount { get; set; }
        public int WinsCount { get; set; }
    }

    public class CreateTeamDto
    {
        public string TeamName { get; set; } = string.Empty;
        public string ShortName { get; set; } = string.Empty;
        public int? CountryId { get; set; }
        public string? TeamLogo { get; set; }
        public string? BannerImage { get; set; }
        public string TeamType { get; set; } = "International";
        public int? FoundedYear { get; set; }
        public string? Captain { get; set; }
        public string? Coach { get; set; }
        public string? HomeGround { get; set; }
        public string? Description { get; set; }
        public bool IsActive { get; set; } = true;
    }

    public class UpdateTeamDto : CreateTeamDto
    {
        public int Id { get; set; }
    }

    public class TeamDetailDto : TeamDto
    {
        public List<PlayerDto> Squad { get; set; } = new List<PlayerDto>();
        public List<MatchDto> RecentMatches { get; set; } = new List<MatchDto>();
        public List<MatchDto> UpcomingMatches { get; set; } = new List<MatchDto>();
    }

    public class TournamentDto
    {
        public int Id { get; set; }
        public string TournamentName { get; set; } = string.Empty;
        public string ShortName { get; set; } = string.Empty;
        public string TournamentType { get; set; } = "International"; // International, Franchise, Domestic
        public string Format { get; set; } = "T20"; // TEST, ODI, T20
        public int? CountryId { get; set; }
        public string? CountryName { get; set; }
        public DateTime? StartDate { get; set; }
        public DateTime? EndDate { get; set; }
        public string? Logo { get; set; }
        public string? Description { get; set; }
        public string? Season { get; set; }
        public bool IsActive { get; set; }
        public int TeamsCount { get; set; }
        public int MatchesCount { get; set; }
        public List<int> TeamIds { get; set; } = new List<int>();
        public List<string> TeamNames { get; set; } = new List<string>();
    }

    public class CreateTournamentDto
    {
        public string TournamentName { get; set; } = string.Empty;
        public string ShortName { get; set; } = string.Empty;
        public string TournamentType { get; set; } = "International";
        public string Format { get; set; } = "T20";
        public int? CountryId { get; set; }
        public DateTime? StartDate { get; set; }
        public DateTime? EndDate { get; set; }
        public string? Logo { get; set; }
        public string? Description { get; set; }
        public string? Season { get; set; }
        public bool IsActive { get; set; } = true;
        public List<int>? TeamIds { get; set; }
    }

    public class UpdateTournamentDto : CreateTournamentDto
    {
        public int Id { get; set; }
    }

    public class PointsTableDto
    {
        public int TeamId { get; set; }
        public string TeamName { get; set; } = string.Empty;
        public string ShortName { get; set; } = string.Empty;
        public string? TeamLogo { get; set; }
        public int Played { get; set; }
        public int Won { get; set; }
        public int Lost { get; set; }
        public int Tied { get; set; }
        public int NoResult { get; set; }
        public int Points { get; set; }
        public decimal NetRunRate { get; set; }
        public int Position { get; set; }
    }

    public class TournamentDetailDto : TournamentDto
    {
        public List<TeamDto> Teams { get; set; } = new List<TeamDto>();
        public List<MatchDto> Matches { get; set; } = new List<MatchDto>();
        public List<PointsTableDto> PointsTable { get; set; } = new List<PointsTableDto>();
        public List<PlayerDto> TopRunScorers { get; set; } = new List<PlayerDto>();
        public List<PlayerDto> TopWicketTakers { get; set; } = new List<PlayerDto>();
    }
}
