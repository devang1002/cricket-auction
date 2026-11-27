using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations.Schema;
using CricketHeroes.Domain.Common;

namespace CricketHeroes.Domain.Entities
{
    public class Country : BaseEntity
    {
        public string CountryName { get; set; } = string.Empty;
        [NotMapped]
        public string Name { get => CountryName; set => CountryName = value; }
        public string ShortCode { get; set; } = string.Empty;
        [NotMapped]
        public string Code { get => ShortCode; set => ShortCode = value; }
        public string? FlagImage { get; set; }
        public bool IsActive { get; set; } = true;

        public virtual ICollection<Team> Teams { get; set; } = new List<Team>();
        public virtual ICollection<Player> Players { get; set; } = new List<Player>();
        public virtual ICollection<Tournament> Tournaments { get; set; } = new List<Tournament>();
    }

    public class Team : BaseEntity
    {
        public string TeamName { get; set; } = string.Empty;
        public string ShortName { get; set; } = string.Empty;
        public int? CountryId { get; set; }
        public string? TeamLogo { get; set; }
        public string? BannerImage { get; set; }
        public string TeamType { get; set; } = "International"; // International, Franchise, Domestic
        public int? FoundedYear { get; set; }
        public string? Captain { get; set; }
        public string? Coach { get; set; }
        public string? HomeGround { get; set; }
        public string? Description { get; set; }
        public bool IsActive { get; set; } = true;
        public List<int>? Playing11PlayerIds { get; set; } = new();

        public virtual Country? Country { get; set; }
        public virtual ICollection<PlayerTeam> PlayerTeams { get; set; } = new List<PlayerTeam>();
        public virtual ICollection<TournamentTeam> TournamentTeams { get; set; } = new List<TournamentTeam>();
        public virtual ICollection<Match> MatchesAsTeam1 { get; set; } = new List<Match>();
        public virtual ICollection<Match> MatchesAsTeam2 { get; set; } = new List<Match>();
        public virtual ICollection<CricketRecord> TeamRecords { get; set; } = new List<CricketRecord>();
    }

    public class Tournament : BaseEntity
    {
        public string TournamentName { get; set; } = string.Empty;
        public string ShortName { get; set; } = string.Empty;
        public string TournamentType { get; set; } = "International"; // International, Franchise, Domestic
        public string Format { get; set; } = "T20"; // TEST, ODI, T20
        public int? CountryId { get; set; }
        public DateTime? StartDate { get; set; }
        public DateTime? EndDate { get; set; }
        public string? Logo { get; set; }
        public string? BannerImage { get; set; }
        public string? Description { get; set; }
        public string Season { get; set; } = "2026";
        public bool IsActive { get; set; } = true;

        public virtual Country? Country { get; set; }
        public virtual ICollection<TournamentTeam> TournamentTeams { get; set; } = new List<TournamentTeam>();
        public virtual ICollection<Match> Matches { get; set; } = new List<Match>();
        public virtual ICollection<PlayerAchievement> Achievements { get; set; } = new List<PlayerAchievement>();
    }

    public class TournamentTeam
    {
        public int Id { get; set; }
        public int TournamentId { get; set; }
        public int TeamId { get; set; }
        public string? GroupName { get; set; } = "Group A";
        public int? Points { get; set; } = 0;
        public int? MatchesPlayed { get; set; } = 0;
        public int? Won { get; set; } = 0;
        public int? Lost { get; set; } = 0;
        public int? Tied { get; set; } = 0;
        public int? NoResult { get; set; } = 0;
        public decimal? NetRunRate { get; set; } = 0m;

        public virtual Tournament? Tournament { get; set; }
        public virtual Team? Team { get; set; }
    }
}
