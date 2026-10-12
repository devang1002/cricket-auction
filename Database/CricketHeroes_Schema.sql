-- ==============================================================================
-- CRICKET HEROES DATABASE SCHEMA
-- SQL Server 2019 / 2022 / Azure SQL compatible
-- ==============================================================================

IF NOT EXISTS (SELECT * FROM sys.databases WHERE name = 'CricketHeroesDb')
BEGIN
    CREATE DATABASE CricketHeroesDb;
END
GO

USE CricketHeroesDb;
GO

-- 1. Users & Security
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Users')
BEGIN
    CREATE TABLE Users (
        UserId INT IDENTITY(1,1) PRIMARY KEY,
        Name NVARCHAR(150) NOT NULL,
        Email NVARCHAR(255) NOT NULL UNIQUE,
        Phone NVARCHAR(30) NULL,
        PasswordHash NVARCHAR(500) NOT NULL,
        Role NVARCHAR(50) NOT NULL DEFAULT 'User', -- SuperAdmin, Admin, ContentManager, User
        ProfileImage NVARCHAR(500) NULL,
        IsActive BIT NOT NULL DEFAULT 1,
        CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        UpdatedAt DATETIME2 NULL
    );
    CREATE INDEX IX_Users_Email ON Users(Email);
    CREATE INDEX IX_Users_Role ON Users(Role);
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'RefreshTokens')
BEGIN
    CREATE TABLE RefreshTokens (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        UserId INT NOT NULL FOREIGN KEY REFERENCES Users(UserId) ON DELETE CASCADE,
        Token NVARCHAR(500) NOT NULL UNIQUE,
        ExpiresAt DATETIME2 NOT NULL,
        IsRevoked BIT NOT NULL DEFAULT 0,
        CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );
    CREATE INDEX IX_RefreshTokens_UserId ON RefreshTokens(UserId);
    CREATE INDEX IX_RefreshTokens_Token ON RefreshTokens(Token);
END
GO

-- 2. Master Geography & Countries
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Countries')
BEGIN
    CREATE TABLE Countries (
        CountryId INT IDENTITY(1,1) PRIMARY KEY,
        CountryName NVARCHAR(100) NOT NULL UNIQUE,
        ShortCode NVARCHAR(10) NOT NULL UNIQUE,
        FlagImage NVARCHAR(500) NULL,
        IsActive BIT NOT NULL DEFAULT 1
    );
END
GO

-- 3. Teams
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Teams')
BEGIN
    CREATE TABLE Teams (
        TeamId INT IDENTITY(1,1) PRIMARY KEY,
        TeamName NVARCHAR(150) NOT NULL,
        ShortName NVARCHAR(20) NOT NULL,
        CountryId INT NULL FOREIGN KEY REFERENCES Countries(CountryId),
        TeamLogo NVARCHAR(500) NULL,
        BannerImage NVARCHAR(500) NULL,
        TeamType NVARCHAR(50) NOT NULL DEFAULT 'International', -- International, Franchise, Domestic
        FoundedYear INT NULL,
        Captain NVARCHAR(150) NULL,
        Coach NVARCHAR(150) NULL,
        HomeGround NVARCHAR(200) NULL,
        Description NVARCHAR(MAX) NULL,
        IsActive BIT NOT NULL DEFAULT 1,
        CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        UpdatedAt DATETIME2 NULL
    );
    CREATE INDEX IX_Teams_TeamType ON Teams(TeamType);
END
GO

-- 4. Tournaments
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Tournaments')
BEGIN
    CREATE TABLE Tournaments (
        TournamentId INT IDENTITY(1,1) PRIMARY KEY,
        TournamentName NVARCHAR(200) NOT NULL,
        ShortName NVARCHAR(50) NOT NULL,
        TournamentType NVARCHAR(50) NOT NULL DEFAULT 'League', -- ICC, League, Bilateral, Domestic
        CountryId INT NULL FOREIGN KEY REFERENCES Countries(CountryId),
        StartDate DATE NOT NULL,
        EndDate DATE NOT NULL,
        Logo NVARCHAR(500) NULL,
        BannerImage NVARCHAR(500) NULL,
        Description NVARCHAR(MAX) NULL,
        Season NVARCHAR(50) NOT NULL DEFAULT '2026',
        IsActive BIT NOT NULL DEFAULT 1,
        CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        UpdatedAt DATETIME2 NULL
    );
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'TournamentTeams')
BEGIN
    CREATE TABLE TournamentTeams (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        TournamentId INT NOT NULL FOREIGN KEY REFERENCES Tournaments(TournamentId) ON DELETE CASCADE,
        TeamId INT NOT NULL FOREIGN KEY REFERENCES Teams(TeamId) ON DELETE CASCADE,
        GroupName NVARCHAR(50) NULL DEFAULT 'Group A',
        Points INT NOT NULL DEFAULT 0,
        MatchesPlayed INT NOT NULL DEFAULT 0,
        Won INT NOT NULL DEFAULT 0,
        Lost INT NOT NULL DEFAULT 0,
        Tied INT NOT NULL DEFAULT 0,
        NoResult INT NOT NULL DEFAULT 0,
        NetRunRate DECIMAL(6,3) NOT NULL DEFAULT 0.000,
        CONSTRAINT UQ_Tournament_Team UNIQUE (TournamentId, TeamId)
    );
END
GO

-- 5. Players & Career Master
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Players')
BEGIN
    CREATE TABLE Players (
        PlayerId INT IDENTITY(1,1) PRIMARY KEY,
        FullName NVARCHAR(150) NOT NULL,
        ShortName NVARCHAR(50) NULL,
        DisplayName NVARCHAR(100) NOT NULL,
        DateOfBirth DATE NULL,
        Nationality NVARCHAR(100) NOT NULL,
        CountryId INT NULL FOREIGN KEY REFERENCES Countries(CountryId),
        CurrentTeamId INT NULL FOREIGN KEY REFERENCES Teams(TeamId),
        ProfileImage NVARCHAR(500) NULL,
        BannerImage NVARCHAR(500) NULL,
        PlayingRole NVARCHAR(50) NOT NULL DEFAULT 'Batsman', -- Batsman, Bowler, AllRounder, WicketKeeper
        BattingStyle NVARCHAR(50) NOT NULL DEFAULT 'RightHand', -- RightHand, LeftHand
        BowlingStyle NVARCHAR(50) NOT NULL DEFAULT 'RightArmFast', -- RightArmFast, LeftArmFast, RightArmSpin, LeftArmSpin, None
        JerseyNumber INT NULL,
        DebutDate DATE NULL,
        RetirementDate DATE NULL,
        IsRetired BIT NOT NULL DEFAULT 0,
        IsActive BIT NOT NULL DEFAULT 1,
        Biography NVARCHAR(MAX) NULL,
        CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        UpdatedAt DATETIME2 NULL
    );
    CREATE INDEX IX_Players_DisplayName ON Players(DisplayName);
    CREATE INDEX IX_Players_PlayingRole ON Players(PlayingRole);
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'PlayerTeams')
BEGIN
    CREATE TABLE PlayerTeams (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        PlayerId INT NOT NULL FOREIGN KEY REFERENCES Players(PlayerId) ON DELETE CASCADE,
        TeamId INT NOT NULL FOREIGN KEY REFERENCES Teams(TeamId) ON DELETE CASCADE,
        StartDate DATE NULL,
        EndDate DATE NULL,
        IsCurrentTeam BIT NOT NULL DEFAULT 1
    );
END
GO

-- 6. Player Aggregated Career Stats (TEST, ODI, T20, T20I)
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'PlayerCareerStats')
BEGIN
    CREATE TABLE PlayerCareerStats (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        PlayerId INT NOT NULL FOREIGN KEY REFERENCES Players(PlayerId) ON DELETE CASCADE,
        MatchFormat NVARCHAR(20) NOT NULL, -- TEST, ODI, T20, T20I
        Matches INT NOT NULL DEFAULT 0,
        Innings INT NOT NULL DEFAULT 0,
        Runs INT NOT NULL DEFAULT 0,
        HighestScore INT NOT NULL DEFAULT 0,
        BattingAverage DECIMAL(6,2) NOT NULL DEFAULT 0.00,
        StrikeRate DECIMAL(6,2) NOT NULL DEFAULT 0.00,
        Hundreds INT NOT NULL DEFAULT 0,
        Fifties INT NOT NULL DEFAULT 0,
        Fours INT NOT NULL DEFAULT 0,
        Sixes INT NOT NULL DEFAULT 0,
        NotOuts INT NOT NULL DEFAULT 0,
        Overs DECIMAL(6,1) NOT NULL DEFAULT 0.0,
        Maidens INT NOT NULL DEFAULT 0,
        Wickets INT NOT NULL DEFAULT 0,
        BestBowling NVARCHAR(20) NULL DEFAULT '0/0',
        BowlingAverage DECIMAL(6,2) NOT NULL DEFAULT 0.00,
        BowlingEconomy DECIMAL(6,2) NOT NULL DEFAULT 0.00,
        BowlingStrikeRate DECIMAL(6,2) NOT NULL DEFAULT 0.00,
        FourWickets INT NOT NULL DEFAULT 0,
        FiveWickets INT NOT NULL DEFAULT 0,
        TenWickets INT NOT NULL DEFAULT 0,
        Catches INT NOT NULL DEFAULT 0,
        Stumpings INT NOT NULL DEFAULT 0,
        UpdatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        CONSTRAINT UQ_Player_Format UNIQUE (PlayerId, MatchFormat)
    );
    CREATE INDEX IX_PlayerCareerStats_PlayerId ON PlayerCareerStats(PlayerId);
END
GO

-- 7. Matches & Live Matches
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Matches')
BEGIN
    CREATE TABLE Matches (
        MatchId INT IDENTITY(1,1) PRIMARY KEY,
        TournamentId INT NOT NULL FOREIGN KEY REFERENCES Tournaments(TournamentId),
        MatchType NVARCHAR(50) NOT NULL DEFAULT 'T20', -- Test, ODI, T20, T20I, League, Final, SemiFinal
        Season NVARCHAR(50) NOT NULL DEFAULT '2026',
        Team1Id INT NOT NULL FOREIGN KEY REFERENCES Teams(TeamId),
        Team2Id INT NOT NULL FOREIGN KEY REFERENCES Teams(TeamId),
        Venue NVARCHAR(200) NOT NULL,
        MatchDate DATE NOT NULL,
        StartTime TIME NOT NULL,
        Status NVARCHAR(50) NOT NULL DEFAULT 'Upcoming', -- Upcoming, Live, Completed, Abandoned, Postponed
        TossWinnerTeamId INT NULL FOREIGN KEY REFERENCES Teams(TeamId),
        TossDecision NVARCHAR(20) NULL, -- Bat, Bowl
        WinnerTeamId INT NULL FOREIGN KEY REFERENCES Teams(TeamId),
        ResultSummary NVARCHAR(300) NULL,
        PlayerOfMatchId INT NULL FOREIGN KEY REFERENCES Players(PlayerId),
        CurrentInningsNumber INT NOT NULL DEFAULT 1,
        TotalOvers INT NOT NULL DEFAULT 20,
        TargetRuns INT NULL,
        CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        UpdatedAt DATETIME2 NULL
    );
    CREATE INDEX IX_Matches_Status ON Matches(Status);
    CREATE INDEX IX_Matches_MatchDate ON Matches(MatchDate);
END
GO

-- 8. Match Innings
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'MatchInnings')
BEGIN
    CREATE TABLE MatchInnings (
        InningsId INT IDENTITY(1,1) PRIMARY KEY,
        MatchId INT NOT NULL FOREIGN KEY REFERENCES Matches(MatchId) ON DELETE CASCADE,
        InningsNumber INT NOT NULL,
        BattingTeamId INT NOT NULL FOREIGN KEY REFERENCES Teams(TeamId),
        BowlingTeamId INT NOT NULL FOREIGN KEY REFERENCES Teams(TeamId),
        TotalRuns INT NOT NULL DEFAULT 0,
        Wickets INT NOT NULL DEFAULT 0,
        Overs DECIMAL(4,1) NOT NULL DEFAULT 0.0,
        Extras INT NOT NULL DEFAULT 0,
        Byes INT NOT NULL DEFAULT 0,
        LegByes INT NOT NULL DEFAULT 0,
        Wides INT NOT NULL DEFAULT 0,
        NoBalls INT NOT NULL DEFAULT 0,
        Penalty INT NOT NULL DEFAULT 0,
        IsCompleted BIT NOT NULL DEFAULT 0,
        CONSTRAINT UQ_Match_Innings UNIQUE (MatchId, InningsNumber)
    );
END
GO

-- 9. Batting & Bowling Performances
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'BattingPerformances')
BEGIN
    CREATE TABLE BattingPerformances (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        InningsId INT NOT NULL FOREIGN KEY REFERENCES MatchInnings(InningsId) ON DELETE CASCADE,
        MatchId INT NOT NULL FOREIGN KEY REFERENCES Matches(MatchId),
        PlayerId INT NOT NULL FOREIGN KEY REFERENCES Players(PlayerId),
        BattingPosition INT NOT NULL DEFAULT 1,
        Runs INT NOT NULL DEFAULT 0,
        BallsFaced INT NOT NULL DEFAULT 0,
        Fours INT NOT NULL DEFAULT 0,
        Sixes INT NOT NULL DEFAULT 0,
        StrikeRate DECIMAL(6,2) NOT NULL DEFAULT 0.00,
        DismissalType NVARCHAR(50) NULL DEFAULT 'Not Out', -- Bowled, Caught, LBW, Run Out, Stumped, Not Out
        BowlerId INT NULL FOREIGN KEY REFERENCES Players(PlayerId),
        FielderId INT NULL FOREIGN KEY REFERENCES Players(PlayerId),
        IsNotOut BIT NOT NULL DEFAULT 1
    );
    CREATE INDEX IX_BattingPerformances_PlayerId ON BattingPerformances(PlayerId);
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'BowlingPerformances')
BEGIN
    CREATE TABLE BowlingPerformances (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        InningsId INT NOT NULL FOREIGN KEY REFERENCES MatchInnings(InningsId) ON DELETE CASCADE,
        MatchId INT NOT NULL FOREIGN KEY REFERENCES Matches(MatchId),
        PlayerId INT NOT NULL FOREIGN KEY REFERENCES Players(PlayerId),
        Overs DECIMAL(4,1) NOT NULL DEFAULT 0.0,
        Maidens INT NOT NULL DEFAULT 0,
        RunsConceded INT NOT NULL DEFAULT 0,
        Wickets INT NOT NULL DEFAULT 0,
        Economy DECIMAL(6,2) NOT NULL DEFAULT 0.00,
        Wides INT NOT NULL DEFAULT 0,
        NoBalls INT NOT NULL DEFAULT 0,
        DotBalls INT NOT NULL DEFAULT 0
    );
    CREATE INDEX IX_BowlingPerformances_PlayerId ON BowlingPerformances(PlayerId);
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'FieldingPerformances')
BEGIN
    CREATE TABLE FieldingPerformances (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        MatchId INT NOT NULL FOREIGN KEY REFERENCES Matches(MatchId) ON DELETE CASCADE,
        PlayerId INT NOT NULL FOREIGN KEY REFERENCES Players(PlayerId),
        Catches INT NOT NULL DEFAULT 0,
        RunOuts INT NOT NULL DEFAULT 0,
        Stumpings INT NOT NULL DEFAULT 0
    );
END
GO

-- 10. Live Ball-by-Ball Timeline
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'BallByBall')
BEGIN
    CREATE TABLE BallByBall (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        MatchId INT NOT NULL FOREIGN KEY REFERENCES Matches(MatchId) ON DELETE CASCADE,
        InningsId INT NOT NULL FOREIGN KEY REFERENCES MatchInnings(InningsId),
        OverNumber INT NOT NULL,
        BallNumber INT NOT NULL,
        BatsmanId INT NOT NULL FOREIGN KEY REFERENCES Players(PlayerId),
        BowlerId INT NOT NULL FOREIGN KEY REFERENCES Players(PlayerId),
        NonStrikerId INT NULL FOREIGN KEY REFERENCES Players(PlayerId),
        RunsScored INT NOT NULL DEFAULT 0,
        Extras INT NOT NULL DEFAULT 0,
        ExtraType NVARCHAR(20) NULL, -- WD, NB, B, LB, None
        IsWicket BIT NOT NULL DEFAULT 0,
        DismissalType NVARCHAR(50) NULL,
        OutPlayerId INT NULL FOREIGN KEY REFERENCES Players(PlayerId),
        Commentary NVARCHAR(500) NULL,
        CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );
    CREATE INDEX IX_BallByBall_Match_Innings ON BallByBall(MatchId, InningsId);
END
GO

-- 11. Partnerships
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Partnerships')
BEGIN
    CREATE TABLE Partnerships (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        MatchId INT NOT NULL FOREIGN KEY REFERENCES Matches(MatchId) ON DELETE CASCADE,
        InningsId INT NOT NULL FOREIGN KEY REFERENCES MatchInnings(InningsId),
        WicketNumber INT NOT NULL,
        Batsman1Id INT NOT NULL FOREIGN KEY REFERENCES Players(PlayerId),
        Batsman2Id INT NOT NULL FOREIGN KEY REFERENCES Players(PlayerId),
        Runs INT NOT NULL DEFAULT 0,
        Balls INT NOT NULL DEFAULT 0
    );
END
GO

-- 12. Dynamic Cricket Hero Score & Ranking Engine
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'HeroScores')
BEGIN
    CREATE TABLE HeroScores (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        PlayerId INT NOT NULL UNIQUE FOREIGN KEY REFERENCES Players(PlayerId) ON DELETE CASCADE,
        OverallScore DECIMAL(5,2) NOT NULL DEFAULT 75.00, -- 0 to 100
        PerformanceScore DECIMAL(5,2) NOT NULL DEFAULT 75.00,
        ConsistencyScore DECIMAL(5,2) NOT NULL DEFAULT 75.00,
        RecentFormScore DECIMAL(5,2) NOT NULL DEFAULT 75.00,
        MatchImpactScore DECIMAL(5,2) NOT NULL DEFAULT 75.00,
        AwardsScore DECIMAL(5,2) NOT NULL DEFAULT 75.00,
        BigMatchScore DECIMAL(5,2) NOT NULL DEFAULT 75.00,
        CalculatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        UpdatedAt DATETIME2 NULL
    );
    CREATE INDEX IX_HeroScores_OverallScore ON HeroScores(OverallScore DESC);
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'HeroScoreConfigs')
BEGIN
    CREATE TABLE HeroScoreConfigs (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        ConfigName NVARCHAR(100) NOT NULL DEFAULT 'Default Global Formula',
        PerformanceWeight DECIMAL(5,2) NOT NULL DEFAULT 30.00, -- 30%
        ConsistencyWeight DECIMAL(5,2) NOT NULL DEFAULT 20.00, -- 20%
        RecentFormWeight DECIMAL(5,2) NOT NULL DEFAULT 20.00, -- 20%
        MatchImpactWeight DECIMAL(5,2) NOT NULL DEFAULT 15.00, -- 15%
        AwardsWeight DECIMAL(5,2) NOT NULL DEFAULT 10.00, -- 10%
        BigMatchWeight DECIMAL(5,2) NOT NULL DEFAULT 5.00, -- 5%
        IsActive BIT NOT NULL DEFAULT 1,
        UpdatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );
END
GO

-- 13. ICC & Global Player Rankings
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'PlayerRankings')
BEGIN
    CREATE TABLE PlayerRankings (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        PlayerId INT NOT NULL FOREIGN KEY REFERENCES Players(PlayerId) ON DELETE CASCADE,
        Category NVARCHAR(50) NOT NULL, -- Batting, Bowling, AllRounder
        Format NVARCHAR(20) NOT NULL, -- TEST, ODI, T20
        Rank INT NOT NULL,
        RatingPoints INT NOT NULL DEFAULT 800,
        MatchesPlayed INT NOT NULL DEFAULT 0,
        BestRating INT NOT NULL DEFAULT 800,
        UpdatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        CONSTRAINT UQ_Ranking_Category_Format_Rank UNIQUE (Category, Format, Rank)
    );
    CREATE INDEX IX_PlayerRankings_Category_Format ON PlayerRankings(Category, Format);
END
GO

-- 14. Achievements & Records
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'PlayerAchievements')
BEGIN
    CREATE TABLE PlayerAchievements (
        AchievementId INT IDENTITY(1,1) PRIMARY KEY,
        PlayerId INT NOT NULL FOREIGN KEY REFERENCES Players(PlayerId) ON DELETE CASCADE,
        Title NVARCHAR(200) NOT NULL,
        Description NVARCHAR(MAX) NULL,
        AchievementDate DATE NULL,
        TournamentId INT NULL FOREIGN KEY REFERENCES Tournaments(TournamentId),
        Category NVARCHAR(100) NOT NULL DEFAULT 'Milestone', -- World Cup Winner, Milestone, Player of Year, Record
        ImageUrl NVARCHAR(500) NULL,
        CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'CricketRecords')
BEGIN
    CREATE TABLE CricketRecords (
        RecordId INT IDENTITY(1,1) PRIMARY KEY,
        Title NVARCHAR(200) NOT NULL,
        Category NVARCHAR(100) NOT NULL DEFAULT 'Batting', -- Batting, Bowling, Team, Match
        Format NVARCHAR(20) NOT NULL DEFAULT 'ALL', -- ALL, TEST, ODI, T20
        RecordHolderPlayerId INT NULL FOREIGN KEY REFERENCES Players(PlayerId),
        RecordHolderTeamId INT NULL FOREIGN KEY REFERENCES Teams(TeamId),
        RecordValue NVARCHAR(100) NOT NULL,
        Description NVARCHAR(MAX) NULL,
        EstablishedDate DATE NULL,
        TournamentId INT NULL FOREIGN KEY REFERENCES Tournaments(TournamentId),
        CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );
END
GO

-- 15. News Module
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'News')
BEGIN
    CREATE TABLE News (
        NewsId INT IDENTITY(1,1) PRIMARY KEY,
        Title NVARCHAR(300) NOT NULL,
        Slug NVARCHAR(350) NOT NULL UNIQUE,
        Summary NVARCHAR(1000) NOT NULL,
        Content NVARCHAR(MAX) NOT NULL,
        FeaturedImage NVARCHAR(500) NULL,
        Category NVARCHAR(50) NOT NULL DEFAULT 'International', -- International, IPL, ODI, Test, T20, Player, Team, Tournament
        Author NVARCHAR(100) NOT NULL DEFAULT 'Editorial Staff',
        PublishedDate DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        Status NVARCHAR(50) NOT NULL DEFAULT 'Published', -- Draft, Published, Archived
        ViewCount INT NOT NULL DEFAULT 0,
        CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        UpdatedAt DATETIME2 NULL
    );
    CREATE INDEX IX_News_Slug ON News(Slug);
    CREATE INDEX IX_News_Category ON News(Category);
END
GO

-- 16. User Engagements: Favorites, Follows & Notifications
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'FavoritePlayers')
BEGIN
    CREATE TABLE FavoritePlayers (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        UserId INT NOT NULL FOREIGN KEY REFERENCES Users(UserId) ON DELETE CASCADE,
        PlayerId INT NOT NULL FOREIGN KEY REFERENCES Players(PlayerId) ON DELETE CASCADE,
        CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        CONSTRAINT UQ_User_FavoritePlayer UNIQUE (UserId, PlayerId)
    );
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'FollowedPlayers')
BEGIN
    CREATE TABLE FollowedPlayers (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        UserId INT NOT NULL FOREIGN KEY REFERENCES Users(UserId) ON DELETE CASCADE,
        PlayerId INT NOT NULL FOREIGN KEY REFERENCES Players(PlayerId) ON DELETE CASCADE,
        CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        CONSTRAINT UQ_User_FollowedPlayer UNIQUE (UserId, PlayerId)
    );
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Notifications')
BEGIN
    CREATE TABLE Notifications (
        NotificationId INT IDENTITY(1,1) PRIMARY KEY,
        UserId INT NOT NULL FOREIGN KEY REFERENCES Users(UserId) ON DELETE CASCADE,
        Title NVARCHAR(200) NOT NULL,
        Message NVARCHAR(1000) NOT NULL,
        Type NVARCHAR(50) NOT NULL DEFAULT 'General', -- MatchStart, MatchCompleted, Achievement, News, General
        IsRead BIT NOT NULL DEFAULT 0,
        ReferenceId NVARCHAR(100) NULL,
        CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );
    CREATE INDEX IX_Notifications_UserId ON Notifications(UserId);
END
GO

-- 17. Application Settings & Audit Logs
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'AppSettings')
BEGIN
    CREATE TABLE AppSettings (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        SettingKey NVARCHAR(100) NOT NULL UNIQUE,
        SettingValue NVARCHAR(MAX) NOT NULL,
        Category NVARCHAR(50) NOT NULL DEFAULT 'General',
        Description NVARCHAR(300) NULL,
        UpdatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'AuditLogs')
BEGIN
    CREATE TABLE AuditLogs (
        AuditLogId INT IDENTITY(1,1) PRIMARY KEY,
        UserId INT NULL FOREIGN KEY REFERENCES Users(UserId) ON DELETE SET NULL,
        Username NVARCHAR(150) NULL,
        Action NVARCHAR(100) NOT NULL, -- Create, Update, Delete, Login, StatusChange
        Module NVARCHAR(100) NOT NULL,
        RecordId NVARCHAR(100) NULL,
        OldValue NVARCHAR(MAX) NULL,
        NewValue NVARCHAR(MAX) NULL,
        IPAddress NVARCHAR(50) NULL,
        CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );
    CREATE INDEX IX_AuditLogs_CreatedAt ON AuditLogs(CreatedAt DESC);
END
GO
