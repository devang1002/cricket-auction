[C_H_script.sql](https://github.com/user-attachments/files/33043935/C_H_script.sql)
USE [CricketHeroesDb]
GO
/****** Object:  Table [dbo].[AppSettings]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[AppSettings](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[SettingKey] [nvarchar](max) NOT NULL,
	[SettingValue] [nvarchar](max) NOT NULL,
	[Description] [nvarchar](max) NULL,
	[GroupName] [nvarchar](max) NOT NULL,
	[UpdatedAt] [datetime2](7) NOT NULL,
 CONSTRAINT [PK_AppSettings] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[AuditLogs]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[AuditLogs](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[UserId] [int] NULL,
	[Action] [nvarchar](max) NOT NULL,
	[Module] [nvarchar](max) NOT NULL,
	[RecordId] [nvarchar](max) NULL,
	[OldValue] [nvarchar](max) NULL,
	[NewValue] [nvarchar](max) NULL,
	[IPAddress] [nvarchar](max) NULL,
	[CreatedAt] [datetime2](7) NOT NULL,
 CONSTRAINT [PK_AuditLogs] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[BallByBalls]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[BallByBalls](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[MatchId] [int] NULL,
	[InningsId] [int] NOT NULL,
	[OverNumber] [int] NOT NULL,
	[BallNumber] [int] NOT NULL,
	[BatsmanId] [int] NOT NULL,
	[BowlerId] [int] NOT NULL,
	[NonStrikerId] [int] NULL,
	[RunsScored] [int] NOT NULL,
	[Extras] [int] NOT NULL,
	[ExtraType] [nvarchar](max) NULL,
	[IsWicket] [bit] NOT NULL,
	[DismissalType] [nvarchar](max) NULL,
	[OutPlayerId] [int] NULL,
	[BallDisplay] [nvarchar](max) NOT NULL,
	[Commentary] [nvarchar](max) NULL,
	[Timestamp] [datetime2](7) NOT NULL,
	[MatchId1] [int] NULL,
 CONSTRAINT [PK_BallByBalls] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[BattingPerformances]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[BattingPerformances](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[InningsId] [int] NOT NULL,
	[MatchId] [int] NULL,
	[PlayerId] [int] NOT NULL,
	[BattingPosition] [int] NOT NULL,
	[Runs] [int] NOT NULL,
	[BallsFaced] [int] NOT NULL,
	[Balls] [int] NOT NULL,
	[Fours] [int] NOT NULL,
	[Sixes] [int] NOT NULL,
	[StrikeRate] [decimal](18, 2) NOT NULL,
	[DismissalType] [nvarchar](max) NOT NULL,
	[Dismissal] [nvarchar](max) NOT NULL,
	[BowlerName] [nvarchar](max) NULL,
	[FielderName] [nvarchar](max) NULL,
	[BowlerId] [int] NULL,
	[FielderId] [int] NULL,
	[IsNotOut] [bit] NOT NULL,
	[MatchId1] [int] NULL,
 CONSTRAINT [PK_BattingPerformances] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[BowlingPerformances]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[BowlingPerformances](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[InningsId] [int] NOT NULL,
	[MatchId] [int] NULL,
	[PlayerId] [int] NOT NULL,
	[Overs] [decimal](18, 2) NOT NULL,
	[Maidens] [int] NOT NULL,
	[RunsConceded] [int] NOT NULL,
	[Wickets] [int] NOT NULL,
	[EconomyRate] [decimal](18, 2) NOT NULL,
	[Economy] [decimal](18, 2) NOT NULL,
	[Wides] [int] NOT NULL,
	[NoBalls] [int] NOT NULL,
	[DotBalls] [int] NOT NULL,
	[MatchId1] [int] NULL,
 CONSTRAINT [PK_BowlingPerformances] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Object:  Table [dbo].[Countries]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[Countries](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[CountryName] [nvarchar](max) NOT NULL,
	[Name] [nvarchar](max) NOT NULL,
	[ShortCode] [nvarchar](max) NOT NULL,
	[Code] [nvarchar](max) NOT NULL,
	[FlagImage] [nvarchar](max) NULL,
	[IsActive] [bit] NOT NULL,
	[CreatedAt] [datetime2](7) NOT NULL,
	[UpdatedAt] [datetime2](7) NULL,
 CONSTRAINT [PK_Countries] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[CricketRecords]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[CricketRecords](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[Category] [nvarchar](max) NOT NULL,
	[Title] [nvarchar](max) NOT NULL,
	[Format] [nvarchar](max) NOT NULL,
	[RecordHolder] [nvarchar](max) NOT NULL,
	[RecordValue] [nvarchar](max) NOT NULL,
	[PlayerId] [int] NULL,
	[TeamId] [int] NULL,
	[Description] [nvarchar](max) NULL,
	[AchievedDate] [datetime2](7) NULL,
	[CreatedAt] [datetime2](7) NOT NULL,
	[UpdatedAt] [datetime2](7) NULL,
 CONSTRAINT [PK_CricketRecords] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[FavoritePlayers]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[FavoritePlayers](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[UserId] [int] NOT NULL,
	[PlayerId] [int] NOT NULL,
	[CreatedAt] [datetime2](7) NOT NULL,
	[PlayerId1] [int] NULL,
 CONSTRAINT [PK_FavoritePlayers] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Object:  Table [dbo].[FieldingPerformances]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[FieldingPerformances](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[MatchId] [int] NOT NULL,
	[PlayerId] [int] NOT NULL,
	[Catches] [int] NOT NULL,
	[RunOuts] [int] NOT NULL,
	[Stumpings] [int] NOT NULL,
	[MatchId1] [int] NULL,
 CONSTRAINT [PK_FieldingPerformances] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Object:  Table [dbo].[FollowedPlayers]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[FollowedPlayers](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[UserId] [int] NOT NULL,
	[PlayerId] [int] NOT NULL,
	[CreatedAt] [datetime2](7) NOT NULL,
 CONSTRAINT [PK_FollowedPlayers] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Object:  Table [dbo].[HeroScoreConfigs]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[HeroScoreConfigs](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[ConfigName] [nvarchar](max) NOT NULL,
	[PerformanceWeight] [decimal](18, 2) NOT NULL,
	[ConsistencyWeight] [decimal](18, 2) NOT NULL,
	[RecentFormWeight] [decimal](18, 2) NOT NULL,
	[MatchImpactWeight] [decimal](18, 2) NOT NULL,
	[AwardsWeight] [decimal](18, 2) NOT NULL,
	[BigMatchWeight] [decimal](18, 2) NOT NULL,
	[IsActive] [bit] NOT NULL,
	[CreatedAt] [datetime2](7) NOT NULL,
	[UpdatedAt] [datetime2](7) NULL,
 CONSTRAINT [PK_HeroScoreConfigs] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[HeroScores]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[HeroScores](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[PlayerId] [int] NOT NULL,
	[TotalScore] [decimal](18, 2) NOT NULL,
	[PerformanceScore] [decimal](18, 2) NOT NULL,
	[ConsistencyScore] [decimal](18, 2) NOT NULL,
	[RecentFormScore] [decimal](18, 2) NOT NULL,
	[MatchImpactScore] [decimal](18, 2) NOT NULL,
	[AwardsScore] [decimal](18, 2) NOT NULL,
	[BigMatchImpactScore] [decimal](18, 2) NOT NULL,
	[PerformanceLevel] [nvarchar](max) NOT NULL,
	[RecentForm] [nvarchar](max) NOT NULL,
	[CareerImpact] [nvarchar](max) NOT NULL,
	[LastCalculatedAt] [datetime2](7) NOT NULL,
 CONSTRAINT [PK_HeroScores] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[Matches]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[Matches](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[TournamentId] [int] NULL,
	[MatchType] [nvarchar](max) NOT NULL,
	[MatchNumber] [nvarchar](max) NULL,
	[Season] [nvarchar](max) NULL,
	[Team1Id] [int] NOT NULL,
	[Team2Id] [int] NOT NULL,
	[Venue] [nvarchar](max) NOT NULL,
	[City] [nvarchar](max) NULL,
	[MatchDate] [datetime2](7) NOT NULL,
	[StartTime] [time](7) NULL,
	[Status] [nvarchar](max) NOT NULL,
	[TossWinnerId] [int] NULL,
	[TossDecision] [nvarchar](max) NULL,
	[WinnerTeamId] [int] NULL,
	[ResultSummary] [nvarchar](max) NULL,
	[PlayerOfMatchId] [int] NULL,
	[CurrentInningsNumber] [int] NOT NULL,
	[TotalOvers] [int] NOT NULL,
	[TargetRuns] [int] NULL,
	[TossWinnerTeamId] [int] NULL,
	[CreatedAt] [datetime2](7) NOT NULL,
	[UpdatedAt] [datetime2](7) NULL,
 CONSTRAINT [PK_Matches] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[MatchInnings]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[MatchInnings](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[MatchId] [int] NOT NULL,
	[InningsNumber] [int] NOT NULL,
	[BattingTeamId] [int] NOT NULL,
	[BowlingTeamId] [int] NOT NULL,
	[TotalRuns] [int] NOT NULL,
	[Wickets] [int] NOT NULL,
	[Overs] [decimal](18, 2) NOT NULL,
	[Extras] [int] NOT NULL,
	[Byes] [int] NOT NULL,
	[LegByes] [int] NOT NULL,
	[Wides] [int] NOT NULL,
	[NoBalls] [int] NOT NULL,
	[PenaltyRuns] [int] NOT NULL,
	[IsDeclared] [bit] NOT NULL,
	[IsCompleted] [bit] NOT NULL,
 CONSTRAINT [PK_MatchInnings] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Object:  Table [dbo].[News]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[News](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[Title] [nvarchar](max) NOT NULL,
	[Slug] [nvarchar](max) NOT NULL,
	[Summary] [nvarchar](max) NULL,
	[Content] [nvarchar](max) NOT NULL,
	[FeaturedImage] [nvarchar](max) NULL,
	[Category] [nvarchar](max) NOT NULL,
	[Author] [nvarchar](max) NOT NULL,
	[PublishedDate] [datetime2](7) NOT NULL,
	[Status] [nvarchar](max) NOT NULL,
	[ViewsCount] [int] NOT NULL,
	[IsActive] [bit] NOT NULL,
	[CreatedAt] [datetime2](7) NOT NULL,
	[UpdatedAt] [datetime2](7) NULL,
 CONSTRAINT [PK_News] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[Notifications]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[Notifications](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[UserId] [int] NULL,
	[Title] [nvarchar](max) NOT NULL,
	[Message] [nvarchar](max) NOT NULL,
	[Type] [nvarchar](max) NOT NULL,
	[TargetUrl] [nvarchar](max) NULL,
	[IsRead] [bit] NOT NULL,
	[CreatedAt] [datetime2](7) NOT NULL,
 CONSTRAINT [PK_Notifications] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[Partnerships]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[Partnerships](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[MatchId] [int] NULL,
	[InningsId] [int] NOT NULL,
	[WicketNumber] [int] NOT NULL,
	[Batsman1Id] [int] NULL,
	[Player1Name] [nvarchar](max) NOT NULL,
	[Player1Runs] [int] NOT NULL,
	[Batsman2Id] [int] NULL,
	[Player2Name] [nvarchar](max) NOT NULL,
	[Player2Runs] [int] NOT NULL,
	[PartnershipRuns] [int] NOT NULL,
	[Balls] [int] NOT NULL,
	[MatchId1] [int] NULL,
 CONSTRAINT [PK_Partnerships] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[PlayerAchievements]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[PlayerAchievements](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[PlayerId] [int] NOT NULL,
	[Title] [nvarchar](max) NOT NULL,
	[Description] [nvarchar](max) NULL,
	[AchievementDate] [datetime2](7) NULL,
	[Tournament] [nvarchar](max) NULL,
	[Image] [nvarchar](max) NULL,
	[Category] [nvarchar](max) NULL,
	[TournamentId] [int] NULL,
	[CreatedAt] [datetime2](7) NOT NULL,
	[UpdatedAt] [datetime2](7) NULL,
 CONSTRAINT [PK_PlayerAchievements] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[PlayerCareerStats]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[PlayerCareerStats](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[PlayerId] [int] NOT NULL,
	[Format] [nvarchar](450) NOT NULL,
	[Matches] [int] NOT NULL,
	[Innings] [int] NOT NULL,
	[NotOuts] [int] NOT NULL,
	[Runs] [int] NOT NULL,
	[HighestScore] [int] NOT NULL,
	[IsHighestScoreNotOut] [bit] NOT NULL,
	[BattingAverage] [decimal](18, 2) NOT NULL,
	[BallsFaced] [int] NOT NULL,
	[BattingStrikeRate] [decimal](18, 2) NOT NULL,
	[Hundreds] [int] NOT NULL,
	[Fifties] [int] NOT NULL,
	[Fours] [int] NOT NULL,
	[Sixes] [int] NOT NULL,
	[BowlingInnings] [int] NOT NULL,
	[OversBowled] [decimal](18, 2) NOT NULL,
	[Maidens] [int] NOT NULL,
	[RunsConceded] [int] NOT NULL,
	[Wickets] [int] NOT NULL,
	[BestBowlingMatch] [nvarchar](max) NULL,
	[BowlingAverage] [decimal](18, 2) NOT NULL,
	[EconomyRate] [decimal](18, 2) NOT NULL,
	[BowlingStrikeRate] [decimal](18, 2) NOT NULL,
	[FourWickets] [int] NOT NULL,
	[FiveWickets] [int] NOT NULL,
	[TenWickets] [int] NOT NULL,
	[Catches] [int] NOT NULL,
	[Stumpings] [int] NOT NULL,
	[RunOuts] [int] NOT NULL,
	[UpdatedAt] [datetime2](7) NOT NULL,
 CONSTRAINT [PK_PlayerCareerStats] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[PlayerRankings]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[PlayerRankings](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[PlayerId] [int] NOT NULL,
	[Category] [nvarchar](max) NOT NULL,
	[Format] [nvarchar](max) NOT NULL,
	[Rank] [int] NOT NULL,
	[Rating] [int] NOT NULL,
	[PreviousRank] [int] NULL,
	[UpdatedAt] [datetime2](7) NOT NULL,
 CONSTRAINT [PK_PlayerRankings] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[Players]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[Players](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[FullName] [nvarchar](max) NOT NULL,
	[ShortName] [nvarchar](max) NULL,
	[DisplayName] [nvarchar](max) NOT NULL,
	[DateOfBirth] [datetime2](7) NULL,
	[Nationality] [nvarchar](max) NOT NULL,
	[CountryId] [int] NULL,
	[CurrentTeamId] [int] NULL,
	[ProfileImage] [nvarchar](max) NULL,
	[BannerImage] [nvarchar](max) NULL,
	[PlayingRole] [nvarchar](max) NOT NULL,
	[BattingStyle] [nvarchar](max) NOT NULL,
	[BowlingStyle] [nvarchar](max) NOT NULL,
	[JerseyNumber] [int] NULL,
	[DebutDate] [datetime2](7) NULL,
	[RetirementDate] [datetime2](7) NULL,
	[IsRetired] [bit] NOT NULL,
	[IsActive] [bit] NOT NULL,
	[Biography] [nvarchar](max) NULL,
	[CreatedAt] [datetime2](7) NOT NULL,
	[UpdatedAt] [datetime2](7) NULL,
 CONSTRAINT [PK_Players] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[PlayerTeams]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[PlayerTeams](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[PlayerId] [int] NOT NULL,
	[TeamId] [int] NOT NULL,
	[StartDate] [datetime2](7) NULL,
	[EndDate] [datetime2](7) NULL,
	[IsCurrentTeam] [bit] NOT NULL,
 CONSTRAINT [PK_PlayerTeams] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Object:  Table [dbo].[RefreshTokens]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[RefreshTokens](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[UserId] [int] NOT NULL,
	[Token] [nvarchar](max) NOT NULL,
	[ExpiresAt] [datetime2](7) NOT NULL,
	[IsRevoked] [bit] NOT NULL,
	[CreatedAt] [datetime2](7) NOT NULL,
 CONSTRAINT [PK_RefreshTokens] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[Teams]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[Teams](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[TeamName] [nvarchar](max) NOT NULL,
	[ShortName] [nvarchar](max) NOT NULL,
	[CountryId] [int] NULL,
	[TeamLogo] [nvarchar](max) NULL,
	[BannerImage] [nvarchar](max) NULL,
	[TeamType] [nvarchar](max) NOT NULL,
	[FoundedYear] [int] NULL,
	[Captain] [nvarchar](max) NULL,
	[Coach] [nvarchar](max) NULL,
	[HomeGround] [nvarchar](max) NULL,
	[Description] [nvarchar](max) NULL,
	[IsActive] [bit] NOT NULL,
	[CreatedAt] [datetime2](7) NOT NULL,
	[UpdatedAt] [datetime2](7) NULL,
 CONSTRAINT [PK_Teams] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[Tournaments]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[Tournaments](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[TournamentName] [nvarchar](max) NOT NULL,
	[ShortName] [nvarchar](max) NOT NULL,
	[TournamentType] [nvarchar](max) NOT NULL,
	[Format] [nvarchar](max) NOT NULL,
	[CountryId] [int] NULL,
	[StartDate] [datetime2](7) NULL,
	[EndDate] [datetime2](7) NULL,
	[Logo] [nvarchar](max) NULL,
	[BannerImage] [nvarchar](max) NULL,
	[Description] [nvarchar](max) NULL,
	[Season] [nvarchar](max) NOT NULL,
	[IsActive] [bit] NOT NULL,
	[CreatedAt] [datetime2](7) NOT NULL,
	[UpdatedAt] [datetime2](7) NULL,
 CONSTRAINT [PK_Tournaments] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[TournamentTeams]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[TournamentTeams](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[TournamentId] [int] NOT NULL,
	[TeamId] [int] NOT NULL,
	[GroupName] [nvarchar](max) NULL,
	[Points] [int] NOT NULL,
	[MatchesPlayed] [int] NOT NULL,
	[Won] [int] NOT NULL,
	[Lost] [int] NOT NULL,
	[Tied] [int] NOT NULL,
	[NoResult] [int] NOT NULL,
	[NetRunRate] [decimal](18, 2) NOT NULL,
 CONSTRAINT [PK_TournamentTeams] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[Users]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[Users](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[Name] [nvarchar](max) NOT NULL,
	[Email] [nvarchar](450) NOT NULL,
	[Phone] [nvarchar](max) NULL,
	[PasswordHash] [nvarchar](max) NOT NULL,
	[Role] [nvarchar](max) NOT NULL,
	[ProfileImage] [nvarchar](max) NULL,
	[IsActive] [bit] NOT NULL,
	[CreatedAt] [datetime2](7) NOT NULL,
	[UpdatedAt] [datetime2](7) NULL,
 CONSTRAINT [PK_Users] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
ALTER TABLE [dbo].[AuditLogs]  WITH CHECK ADD  CONSTRAINT [FK_AuditLogs_Users_UserId] FOREIGN KEY([UserId])
REFERENCES [dbo].[Users] ([Id])
ON DELETE SET NULL
GO
ALTER TABLE [dbo].[AuditLogs] CHECK CONSTRAINT [FK_AuditLogs_Users_UserId]
GO
ALTER TABLE [dbo].[BallByBalls]  WITH CHECK ADD  CONSTRAINT [FK_BallByBalls_Matches_MatchId] FOREIGN KEY([MatchId])
REFERENCES [dbo].[Matches] ([Id])
GO
ALTER TABLE [dbo].[BallByBalls] CHECK CONSTRAINT [FK_BallByBalls_Matches_MatchId]
GO
ALTER TABLE [dbo].[BallByBalls]  WITH CHECK ADD  CONSTRAINT [FK_BallByBalls_Matches_MatchId1] FOREIGN KEY([MatchId1])
REFERENCES [dbo].[Matches] ([Id])
GO
ALTER TABLE [dbo].[BallByBalls] CHECK CONSTRAINT [FK_BallByBalls_Matches_MatchId1]
GO
ALTER TABLE [dbo].[BallByBalls]  WITH CHECK ADD  CONSTRAINT [FK_BallByBalls_MatchInnings_InningsId] FOREIGN KEY([InningsId])
REFERENCES [dbo].[MatchInnings] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[BallByBalls] CHECK CONSTRAINT [FK_BallByBalls_MatchInnings_InningsId]
GO
ALTER TABLE [dbo].[BallByBalls]  WITH CHECK ADD  CONSTRAINT [FK_BallByBalls_Players_BatsmanId] FOREIGN KEY([BatsmanId])
REFERENCES [dbo].[Players] ([Id])
GO
ALTER TABLE [dbo].[BallByBalls] CHECK CONSTRAINT [FK_BallByBalls_Players_BatsmanId]
GO
ALTER TABLE [dbo].[BallByBalls]  WITH CHECK ADD  CONSTRAINT [FK_BallByBalls_Players_BowlerId] FOREIGN KEY([BowlerId])
REFERENCES [dbo].[Players] ([Id])
GO
ALTER TABLE [dbo].[BallByBalls] CHECK CONSTRAINT [FK_BallByBalls_Players_BowlerId]
GO
ALTER TABLE [dbo].[BallByBalls]  WITH CHECK ADD  CONSTRAINT [FK_BallByBalls_Players_NonStrikerId] FOREIGN KEY([NonStrikerId])
REFERENCES [dbo].[Players] ([Id])
GO
ALTER TABLE [dbo].[BallByBalls] CHECK CONSTRAINT [FK_BallByBalls_Players_NonStrikerId]
GO
ALTER TABLE [dbo].[BallByBalls]  WITH CHECK ADD  CONSTRAINT [FK_BallByBalls_Players_OutPlayerId] FOREIGN KEY([OutPlayerId])
REFERENCES [dbo].[Players] ([Id])
GO
ALTER TABLE [dbo].[BallByBalls] CHECK CONSTRAINT [FK_BallByBalls_Players_OutPlayerId]
GO
ALTER TABLE [dbo].[BattingPerformances]  WITH CHECK ADD  CONSTRAINT [FK_BattingPerformances_Matches_MatchId] FOREIGN KEY([MatchId])
REFERENCES [dbo].[Matches] ([Id])
GO
ALTER TABLE [dbo].[BattingPerformances] CHECK CONSTRAINT [FK_BattingPerformances_Matches_MatchId]
GO
ALTER TABLE [dbo].[BattingPerformances]  WITH CHECK ADD  CONSTRAINT [FK_BattingPerformances_Matches_MatchId1] FOREIGN KEY([MatchId1])
REFERENCES [dbo].[Matches] ([Id])
GO
ALTER TABLE [dbo].[BattingPerformances] CHECK CONSTRAINT [FK_BattingPerformances_Matches_MatchId1]
GO
ALTER TABLE [dbo].[BattingPerformances]  WITH CHECK ADD  CONSTRAINT [FK_BattingPerformances_MatchInnings_InningsId] FOREIGN KEY([InningsId])
REFERENCES [dbo].[MatchInnings] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[BattingPerformances] CHECK CONSTRAINT [FK_BattingPerformances_MatchInnings_InningsId]
GO
ALTER TABLE [dbo].[BattingPerformances]  WITH CHECK ADD  CONSTRAINT [FK_BattingPerformances_Players_BowlerId] FOREIGN KEY([BowlerId])
REFERENCES [dbo].[Players] ([Id])
GO
ALTER TABLE [dbo].[BattingPerformances] CHECK CONSTRAINT [FK_BattingPerformances_Players_BowlerId]
GO
ALTER TABLE [dbo].[BattingPerformances]  WITH CHECK ADD  CONSTRAINT [FK_BattingPerformances_Players_FielderId] FOREIGN KEY([FielderId])
REFERENCES [dbo].[Players] ([Id])
GO
ALTER TABLE [dbo].[BattingPerformances] CHECK CONSTRAINT [FK_BattingPerformances_Players_FielderId]
GO
ALTER TABLE [dbo].[BattingPerformances]  WITH CHECK ADD  CONSTRAINT [FK_BattingPerformances_Players_PlayerId] FOREIGN KEY([PlayerId])
REFERENCES [dbo].[Players] ([Id])
GO
ALTER TABLE [dbo].[BattingPerformances] CHECK CONSTRAINT [FK_BattingPerformances_Players_PlayerId]
GO
ALTER TABLE [dbo].[BowlingPerformances]  WITH CHECK ADD  CONSTRAINT [FK_BowlingPerformances_Matches_MatchId] FOREIGN KEY([MatchId])
REFERENCES [dbo].[Matches] ([Id])
GO
ALTER TABLE [dbo].[BowlingPerformances] CHECK CONSTRAINT [FK_BowlingPerformances_Matches_MatchId]
GO
ALTER TABLE [dbo].[BowlingPerformances]  WITH CHECK ADD  CONSTRAINT [FK_BowlingPerformances_Matches_MatchId1] FOREIGN KEY([MatchId1])
REFERENCES [dbo].[Matches] ([Id])
GO
ALTER TABLE [dbo].[BowlingPerformances] CHECK CONSTRAINT [FK_BowlingPerformances_Matches_MatchId1]
GO
ALTER TABLE [dbo].[BowlingPerformances]  WITH CHECK ADD  CONSTRAINT [FK_BowlingPerformances_MatchInnings_InningsId] FOREIGN KEY([InningsId])
REFERENCES [dbo].[MatchInnings] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[BowlingPerformances] CHECK CONSTRAINT [FK_BowlingPerformances_MatchInnings_InningsId]
GO
ALTER TABLE [dbo].[BowlingPerformances]  WITH CHECK ADD  CONSTRAINT [FK_BowlingPerformances_Players_PlayerId] FOREIGN KEY([PlayerId])
REFERENCES [dbo].[Players] ([Id])
GO
ALTER TABLE [dbo].[BowlingPerformances] CHECK CONSTRAINT [FK_BowlingPerformances_Players_PlayerId]
GO
ALTER TABLE [dbo].[CricketRecords]  WITH CHECK ADD  CONSTRAINT [FK_CricketRecords_Players_PlayerId] FOREIGN KEY([PlayerId])
REFERENCES [dbo].[Players] ([Id])
ON DELETE SET NULL
GO
ALTER TABLE [dbo].[CricketRecords] CHECK CONSTRAINT [FK_CricketRecords_Players_PlayerId]
GO
ALTER TABLE [dbo].[CricketRecords]  WITH CHECK ADD  CONSTRAINT [FK_CricketRecords_Teams_TeamId] FOREIGN KEY([TeamId])
REFERENCES [dbo].[Teams] ([Id])
ON DELETE SET NULL
GO
ALTER TABLE [dbo].[CricketRecords] CHECK CONSTRAINT [FK_CricketRecords_Teams_TeamId]
GO
ALTER TABLE [dbo].[FavoritePlayers]  WITH CHECK ADD  CONSTRAINT [FK_FavoritePlayers_Players_PlayerId] FOREIGN KEY([PlayerId])
REFERENCES [dbo].[Players] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[FavoritePlayers] CHECK CONSTRAINT [FK_FavoritePlayers_Players_PlayerId]
GO
ALTER TABLE [dbo].[FavoritePlayers]  WITH CHECK ADD  CONSTRAINT [FK_FavoritePlayers_Players_PlayerId1] FOREIGN KEY([PlayerId1])
REFERENCES [dbo].[Players] ([Id])
GO
ALTER TABLE [dbo].[FavoritePlayers] CHECK CONSTRAINT [FK_FavoritePlayers_Players_PlayerId1]
GO
ALTER TABLE [dbo].[FavoritePlayers]  WITH CHECK ADD  CONSTRAINT [FK_FavoritePlayers_Users_UserId] FOREIGN KEY([UserId])
REFERENCES [dbo].[Users] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[FavoritePlayers] CHECK CONSTRAINT [FK_FavoritePlayers_Users_UserId]
GO
ALTER TABLE [dbo].[FieldingPerformances]  WITH CHECK ADD  CONSTRAINT [FK_FieldingPerformances_Matches_MatchId] FOREIGN KEY([MatchId])
REFERENCES [dbo].[Matches] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[FieldingPerformances] CHECK CONSTRAINT [FK_FieldingPerformances_Matches_MatchId]
GO
ALTER TABLE [dbo].[FieldingPerformances]  WITH CHECK ADD  CONSTRAINT [FK_FieldingPerformances_Matches_MatchId1] FOREIGN KEY([MatchId1])
REFERENCES [dbo].[Matches] ([Id])
GO
ALTER TABLE [dbo].[FieldingPerformances] CHECK CONSTRAINT [FK_FieldingPerformances_Matches_MatchId1]
GO
ALTER TABLE [dbo].[FieldingPerformances]  WITH CHECK ADD  CONSTRAINT [FK_FieldingPerformances_Players_PlayerId] FOREIGN KEY([PlayerId])
REFERENCES [dbo].[Players] ([Id])
GO
ALTER TABLE [dbo].[FieldingPerformances] CHECK CONSTRAINT [FK_FieldingPerformances_Players_PlayerId]
GO
ALTER TABLE [dbo].[FollowedPlayers]  WITH CHECK ADD  CONSTRAINT [FK_FollowedPlayers_Players_PlayerId] FOREIGN KEY([PlayerId])
REFERENCES [dbo].[Players] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[FollowedPlayers] CHECK CONSTRAINT [FK_FollowedPlayers_Players_PlayerId]
GO
ALTER TABLE [dbo].[FollowedPlayers]  WITH CHECK ADD  CONSTRAINT [FK_FollowedPlayers_Users_UserId] FOREIGN KEY([UserId])
REFERENCES [dbo].[Users] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[FollowedPlayers] CHECK CONSTRAINT [FK_FollowedPlayers_Users_UserId]
GO
ALTER TABLE [dbo].[HeroScores]  WITH CHECK ADD  CONSTRAINT [FK_HeroScores_Players_PlayerId] FOREIGN KEY([PlayerId])
REFERENCES [dbo].[Players] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[HeroScores] CHECK CONSTRAINT [FK_HeroScores_Players_PlayerId]
GO
ALTER TABLE [dbo].[Matches]  WITH CHECK ADD  CONSTRAINT [FK_Matches_Players_PlayerOfMatchId] FOREIGN KEY([PlayerOfMatchId])
REFERENCES [dbo].[Players] ([Id])
ON DELETE SET NULL
GO
ALTER TABLE [dbo].[Matches] CHECK CONSTRAINT [FK_Matches_Players_PlayerOfMatchId]
GO
ALTER TABLE [dbo].[Matches]  WITH CHECK ADD  CONSTRAINT [FK_Matches_Teams_Team1Id] FOREIGN KEY([Team1Id])
REFERENCES [dbo].[Teams] ([Id])
GO
ALTER TABLE [dbo].[Matches] CHECK CONSTRAINT [FK_Matches_Teams_Team1Id]
GO
ALTER TABLE [dbo].[Matches]  WITH CHECK ADD  CONSTRAINT [FK_Matches_Teams_Team2Id] FOREIGN KEY([Team2Id])
REFERENCES [dbo].[Teams] ([Id])
GO
ALTER TABLE [dbo].[Matches] CHECK CONSTRAINT [FK_Matches_Teams_Team2Id]
GO
ALTER TABLE [dbo].[Matches]  WITH CHECK ADD  CONSTRAINT [FK_Matches_Teams_TossWinnerTeamId] FOREIGN KEY([TossWinnerTeamId])
REFERENCES [dbo].[Teams] ([Id])
GO
ALTER TABLE [dbo].[Matches] CHECK CONSTRAINT [FK_Matches_Teams_TossWinnerTeamId]
GO
ALTER TABLE [dbo].[Matches]  WITH CHECK ADD  CONSTRAINT [FK_Matches_Teams_WinnerTeamId] FOREIGN KEY([WinnerTeamId])
REFERENCES [dbo].[Teams] ([Id])
GO
ALTER TABLE [dbo].[Matches] CHECK CONSTRAINT [FK_Matches_Teams_WinnerTeamId]
GO
ALTER TABLE [dbo].[Matches]  WITH CHECK ADD  CONSTRAINT [FK_Matches_Tournaments_TournamentId] FOREIGN KEY([TournamentId])
REFERENCES [dbo].[Tournaments] ([Id])
ON DELETE SET NULL
GO
ALTER TABLE [dbo].[Matches] CHECK CONSTRAINT [FK_Matches_Tournaments_TournamentId]
GO
ALTER TABLE [dbo].[MatchInnings]  WITH CHECK ADD  CONSTRAINT [FK_MatchInnings_Matches_MatchId] FOREIGN KEY([MatchId])
REFERENCES [dbo].[Matches] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[MatchInnings] CHECK CONSTRAINT [FK_MatchInnings_Matches_MatchId]
GO
ALTER TABLE [dbo].[MatchInnings]  WITH CHECK ADD  CONSTRAINT [FK_MatchInnings_Teams_BattingTeamId] FOREIGN KEY([BattingTeamId])
REFERENCES [dbo].[Teams] ([Id])
GO
ALTER TABLE [dbo].[MatchInnings] CHECK CONSTRAINT [FK_MatchInnings_Teams_BattingTeamId]
GO
ALTER TABLE [dbo].[MatchInnings]  WITH CHECK ADD  CONSTRAINT [FK_MatchInnings_Teams_BowlingTeamId] FOREIGN KEY([BowlingTeamId])
REFERENCES [dbo].[Teams] ([Id])
GO
ALTER TABLE [dbo].[MatchInnings] CHECK CONSTRAINT [FK_MatchInnings_Teams_BowlingTeamId]
GO
ALTER TABLE [dbo].[Notifications]  WITH CHECK ADD  CONSTRAINT [FK_Notifications_Users_UserId] FOREIGN KEY([UserId])
REFERENCES [dbo].[Users] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[Notifications] CHECK CONSTRAINT [FK_Notifications_Users_UserId]
GO
ALTER TABLE [dbo].[Partnerships]  WITH CHECK ADD  CONSTRAINT [FK_Partnerships_Matches_MatchId] FOREIGN KEY([MatchId])
REFERENCES [dbo].[Matches] ([Id])
GO
ALTER TABLE [dbo].[Partnerships] CHECK CONSTRAINT [FK_Partnerships_Matches_MatchId]
GO
ALTER TABLE [dbo].[Partnerships]  WITH CHECK ADD  CONSTRAINT [FK_Partnerships_Matches_MatchId1] FOREIGN KEY([MatchId1])
REFERENCES [dbo].[Matches] ([Id])
GO
ALTER TABLE [dbo].[Partnerships] CHECK CONSTRAINT [FK_Partnerships_Matches_MatchId1]
GO
ALTER TABLE [dbo].[Partnerships]  WITH CHECK ADD  CONSTRAINT [FK_Partnerships_MatchInnings_InningsId] FOREIGN KEY([InningsId])
REFERENCES [dbo].[MatchInnings] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[Partnerships] CHECK CONSTRAINT [FK_Partnerships_MatchInnings_InningsId]
GO
ALTER TABLE [dbo].[Partnerships]  WITH CHECK ADD  CONSTRAINT [FK_Partnerships_Players_Batsman1Id] FOREIGN KEY([Batsman1Id])
REFERENCES [dbo].[Players] ([Id])
GO
ALTER TABLE [dbo].[Partnerships] CHECK CONSTRAINT [FK_Partnerships_Players_Batsman1Id]
GO
ALTER TABLE [dbo].[Partnerships]  WITH CHECK ADD  CONSTRAINT [FK_Partnerships_Players_Batsman2Id] FOREIGN KEY([Batsman2Id])
REFERENCES [dbo].[Players] ([Id])
GO
ALTER TABLE [dbo].[Partnerships] CHECK CONSTRAINT [FK_Partnerships_Players_Batsman2Id]
GO
ALTER TABLE [dbo].[PlayerAchievements]  WITH CHECK ADD  CONSTRAINT [FK_PlayerAchievements_Players_PlayerId] FOREIGN KEY([PlayerId])
REFERENCES [dbo].[Players] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[PlayerAchievements] CHECK CONSTRAINT [FK_PlayerAchievements_Players_PlayerId]
GO
ALTER TABLE [dbo].[PlayerAchievements]  WITH CHECK ADD  CONSTRAINT [FK_PlayerAchievements_Tournaments_TournamentId] FOREIGN KEY([TournamentId])
REFERENCES [dbo].[Tournaments] ([Id])
GO
ALTER TABLE [dbo].[PlayerAchievements] CHECK CONSTRAINT [FK_PlayerAchievements_Tournaments_TournamentId]
GO
ALTER TABLE [dbo].[PlayerCareerStats]  WITH CHECK ADD  CONSTRAINT [FK_PlayerCareerStats_Players_PlayerId] FOREIGN KEY([PlayerId])
REFERENCES [dbo].[Players] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[PlayerCareerStats] CHECK CONSTRAINT [FK_PlayerCareerStats_Players_PlayerId]
GO
ALTER TABLE [dbo].[PlayerRankings]  WITH CHECK ADD  CONSTRAINT [FK_PlayerRankings_Players_PlayerId] FOREIGN KEY([PlayerId])
REFERENCES [dbo].[Players] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[PlayerRankings] CHECK CONSTRAINT [FK_PlayerRankings_Players_PlayerId]
GO
ALTER TABLE [dbo].[Players]  WITH CHECK ADD  CONSTRAINT [FK_Players_Countries_CountryId] FOREIGN KEY([CountryId])
REFERENCES [dbo].[Countries] ([Id])
ON DELETE SET NULL
GO
ALTER TABLE [dbo].[Players] CHECK CONSTRAINT [FK_Players_Countries_CountryId]
GO
ALTER TABLE [dbo].[Players]  WITH CHECK ADD  CONSTRAINT [FK_Players_Teams_CurrentTeamId] FOREIGN KEY([CurrentTeamId])
REFERENCES [dbo].[Teams] ([Id])
ON DELETE SET NULL
GO
ALTER TABLE [dbo].[Players] CHECK CONSTRAINT [FK_Players_Teams_CurrentTeamId]
GO
ALTER TABLE [dbo].[PlayerTeams]  WITH CHECK ADD  CONSTRAINT [FK_PlayerTeams_Players_PlayerId] FOREIGN KEY([PlayerId])
REFERENCES [dbo].[Players] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[PlayerTeams] CHECK CONSTRAINT [FK_PlayerTeams_Players_PlayerId]
GO
ALTER TABLE [dbo].[PlayerTeams]  WITH CHECK ADD  CONSTRAINT [FK_PlayerTeams_Teams_TeamId] FOREIGN KEY([TeamId])
REFERENCES [dbo].[Teams] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[PlayerTeams] CHECK CONSTRAINT [FK_PlayerTeams_Teams_TeamId]
GO
ALTER TABLE [dbo].[RefreshTokens]  WITH CHECK ADD  CONSTRAINT [FK_RefreshTokens_Users_UserId] FOREIGN KEY([UserId])
REFERENCES [dbo].[Users] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[RefreshTokens] CHECK CONSTRAINT [FK_RefreshTokens_Users_UserId]
GO
ALTER TABLE [dbo].[Teams]  WITH CHECK ADD  CONSTRAINT [FK_Teams_Countries_CountryId] FOREIGN KEY([CountryId])
REFERENCES [dbo].[Countries] ([Id])
GO
ALTER TABLE [dbo].[Teams] CHECK CONSTRAINT [FK_Teams_Countries_CountryId]
GO
ALTER TABLE [dbo].[Tournaments]  WITH CHECK ADD  CONSTRAINT [FK_Tournaments_Countries_CountryId] FOREIGN KEY([CountryId])
REFERENCES [dbo].[Countries] ([Id])
GO
ALTER TABLE [dbo].[Tournaments] CHECK CONSTRAINT [FK_Tournaments_Countries_CountryId]
GO
ALTER TABLE [dbo].[TournamentTeams]  WITH CHECK ADD  CONSTRAINT [FK_TournamentTeams_Teams_TeamId] FOREIGN KEY([TeamId])
REFERENCES [dbo].[Teams] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[TournamentTeams] CHECK CONSTRAINT [FK_TournamentTeams_Teams_TeamId]
GO
ALTER TABLE [dbo].[TournamentTeams]  WITH CHECK ADD  CONSTRAINT [FK_TournamentTeams_Tournaments_TournamentId] FOREIGN KEY([TournamentId])
REFERENCES [dbo].[Tournaments] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[TournamentTeams] CHECK CONSTRAINT [FK_TournamentTeams_Tournaments_TournamentId]
GO

------------------------------------------------------------------------------------------------------------------------------------


[C_H_script.sql](https://github.com/user-attachments/files/33043996/C_H_script.sql)
USE [CricketHeroesDb]
GO
/****** Object:  Table [dbo].[AppSettings]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[AppSettings](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[SettingKey] [nvarchar](max) NOT NULL,
	[SettingValue] [nvarchar](max) NOT NULL,
	[Description] [nvarchar](max) NULL,
	[GroupName] [nvarchar](max) NOT NULL,
	[UpdatedAt] [datetime2](7) NOT NULL,
 CONSTRAINT [PK_AppSettings] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[AuditLogs]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[AuditLogs](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[UserId] [int] NULL,
	[Action] [nvarchar](max) NOT NULL,
	[Module] [nvarchar](max) NOT NULL,
	[RecordId] [nvarchar](max) NULL,
	[OldValue] [nvarchar](max) NULL,
	[NewValue] [nvarchar](max) NULL,
	[IPAddress] [nvarchar](max) NULL,
	[CreatedAt] [datetime2](7) NOT NULL,
 CONSTRAINT [PK_AuditLogs] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[BallByBalls]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[BallByBalls](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[MatchId] [int] NULL,
	[InningsId] [int] NOT NULL,
	[OverNumber] [int] NOT NULL,
	[BallNumber] [int] NOT NULL,
	[BatsmanId] [int] NOT NULL,
	[BowlerId] [int] NOT NULL,
	[NonStrikerId] [int] NULL,
	[RunsScored] [int] NOT NULL,
	[Extras] [int] NOT NULL,
	[ExtraType] [nvarchar](max) NULL,
	[IsWicket] [bit] NOT NULL,
	[DismissalType] [nvarchar](max) NULL,
	[OutPlayerId] [int] NULL,
	[BallDisplay] [nvarchar](max) NOT NULL,
	[Commentary] [nvarchar](max) NULL,
	[Timestamp] [datetime2](7) NOT NULL,
	[MatchId1] [int] NULL,
 CONSTRAINT [PK_BallByBalls] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[BattingPerformances]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[BattingPerformances](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[InningsId] [int] NOT NULL,
	[MatchId] [int] NULL,
	[PlayerId] [int] NOT NULL,
	[BattingPosition] [int] NOT NULL,
	[Runs] [int] NOT NULL,
	[BallsFaced] [int] NOT NULL,
	[Balls] [int] NOT NULL,
	[Fours] [int] NOT NULL,
	[Sixes] [int] NOT NULL,
	[StrikeRate] [decimal](18, 2) NOT NULL,
	[DismissalType] [nvarchar](max) NOT NULL,
	[Dismissal] [nvarchar](max) NOT NULL,
	[BowlerName] [nvarchar](max) NULL,
	[FielderName] [nvarchar](max) NULL,
	[BowlerId] [int] NULL,
	[FielderId] [int] NULL,
	[IsNotOut] [bit] NOT NULL,
	[MatchId1] [int] NULL,
 CONSTRAINT [PK_BattingPerformances] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[BowlingPerformances]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[BowlingPerformances](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[InningsId] [int] NOT NULL,
	[MatchId] [int] NULL,
	[PlayerId] [int] NOT NULL,
	[Overs] [decimal](18, 2) NOT NULL,
	[Maidens] [int] NOT NULL,
	[RunsConceded] [int] NOT NULL,
	[Wickets] [int] NOT NULL,
	[EconomyRate] [decimal](18, 2) NOT NULL,
	[Economy] [decimal](18, 2) NOT NULL,
	[Wides] [int] NOT NULL,
	[NoBalls] [int] NOT NULL,
	[DotBalls] [int] NOT NULL,
	[MatchId1] [int] NULL,
 CONSTRAINT [PK_BowlingPerformances] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Object:  Table [dbo].[Countries]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[Countries](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[CountryName] [nvarchar](max) NOT NULL,
	[Name] [nvarchar](max) NOT NULL,
	[ShortCode] [nvarchar](max) NOT NULL,
	[Code] [nvarchar](max) NOT NULL,
	[FlagImage] [nvarchar](max) NULL,
	[IsActive] [bit] NOT NULL,
	[CreatedAt] [datetime2](7) NOT NULL,
	[UpdatedAt] [datetime2](7) NULL,
 CONSTRAINT [PK_Countries] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[CricketRecords]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[CricketRecords](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[Category] [nvarchar](max) NOT NULL,
	[Title] [nvarchar](max) NOT NULL,
	[Format] [nvarchar](max) NOT NULL,
	[RecordHolder] [nvarchar](max) NOT NULL,
	[RecordValue] [nvarchar](max) NOT NULL,
	[PlayerId] [int] NULL,
	[TeamId] [int] NULL,
	[Description] [nvarchar](max) NULL,
	[AchievedDate] [datetime2](7) NULL,
	[CreatedAt] [datetime2](7) NOT NULL,
	[UpdatedAt] [datetime2](7) NULL,
 CONSTRAINT [PK_CricketRecords] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[FavoritePlayers]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[FavoritePlayers](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[UserId] [int] NOT NULL,
	[PlayerId] [int] NOT NULL,
	[CreatedAt] [datetime2](7) NOT NULL,
	[PlayerId1] [int] NULL,
 CONSTRAINT [PK_FavoritePlayers] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Object:  Table [dbo].[FieldingPerformances]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[FieldingPerformances](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[MatchId] [int] NOT NULL,
	[PlayerId] [int] NOT NULL,
	[Catches] [int] NOT NULL,
	[RunOuts] [int] NOT NULL,
	[Stumpings] [int] NOT NULL,
	[MatchId1] [int] NULL,
 CONSTRAINT [PK_FieldingPerformances] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Object:  Table [dbo].[FollowedPlayers]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[FollowedPlayers](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[UserId] [int] NOT NULL,
	[PlayerId] [int] NOT NULL,
	[CreatedAt] [datetime2](7) NOT NULL,
 CONSTRAINT [PK_FollowedPlayers] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Object:  Table [dbo].[HeroScoreConfigs]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[HeroScoreConfigs](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[ConfigName] [nvarchar](max) NOT NULL,
	[PerformanceWeight] [decimal](18, 2) NOT NULL,
	[ConsistencyWeight] [decimal](18, 2) NOT NULL,
	[RecentFormWeight] [decimal](18, 2) NOT NULL,
	[MatchImpactWeight] [decimal](18, 2) NOT NULL,
	[AwardsWeight] [decimal](18, 2) NOT NULL,
	[BigMatchWeight] [decimal](18, 2) NOT NULL,
	[IsActive] [bit] NOT NULL,
	[CreatedAt] [datetime2](7) NOT NULL,
	[UpdatedAt] [datetime2](7) NULL,
 CONSTRAINT [PK_HeroScoreConfigs] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[HeroScores]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[HeroScores](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[PlayerId] [int] NOT NULL,
	[TotalScore] [decimal](18, 2) NOT NULL,
	[PerformanceScore] [decimal](18, 2) NOT NULL,
	[ConsistencyScore] [decimal](18, 2) NOT NULL,
	[RecentFormScore] [decimal](18, 2) NOT NULL,
	[MatchImpactScore] [decimal](18, 2) NOT NULL,
	[AwardsScore] [decimal](18, 2) NOT NULL,
	[BigMatchImpactScore] [decimal](18, 2) NOT NULL,
	[PerformanceLevel] [nvarchar](max) NOT NULL,
	[RecentForm] [nvarchar](max) NOT NULL,
	[CareerImpact] [nvarchar](max) NOT NULL,
	[LastCalculatedAt] [datetime2](7) NOT NULL,
 CONSTRAINT [PK_HeroScores] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[Matches]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[Matches](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[TournamentId] [int] NULL,
	[MatchType] [nvarchar](max) NOT NULL,
	[MatchNumber] [nvarchar](max) NULL,
	[Season] [nvarchar](max) NULL,
	[Team1Id] [int] NOT NULL,
	[Team2Id] [int] NOT NULL,
	[Venue] [nvarchar](max) NOT NULL,
	[City] [nvarchar](max) NULL,
	[MatchDate] [datetime2](7) NOT NULL,
	[StartTime] [time](7) NULL,
	[Status] [nvarchar](max) NOT NULL,
	[TossWinnerId] [int] NULL,
	[TossDecision] [nvarchar](max) NULL,
	[WinnerTeamId] [int] NULL,
	[ResultSummary] [nvarchar](max) NULL,
	[PlayerOfMatchId] [int] NULL,
	[CurrentInningsNumber] [int] NOT NULL,
	[TotalOvers] [int] NOT NULL,
	[TargetRuns] [int] NULL,
	[TossWinnerTeamId] [int] NULL,
	[CreatedAt] [datetime2](7) NOT NULL,
	[UpdatedAt] [datetime2](7) NULL,
 CONSTRAINT [PK_Matches] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[MatchInnings]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[MatchInnings](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[MatchId] [int] NOT NULL,
	[InningsNumber] [int] NOT NULL,
	[BattingTeamId] [int] NOT NULL,
	[BowlingTeamId] [int] NOT NULL,
	[TotalRuns] [int] NOT NULL,
	[Wickets] [int] NOT NULL,
	[Overs] [decimal](18, 2) NOT NULL,
	[Extras] [int] NOT NULL,
	[Byes] [int] NOT NULL,
	[LegByes] [int] NOT NULL,
	[Wides] [int] NOT NULL,
	[NoBalls] [int] NOT NULL,
	[PenaltyRuns] [int] NOT NULL,
	[IsDeclared] [bit] NOT NULL,
	[IsCompleted] [bit] NOT NULL,
 CONSTRAINT [PK_MatchInnings] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Object:  Table [dbo].[News]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[News](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[Title] [nvarchar](max) NOT NULL,
	[Slug] [nvarchar](max) NOT NULL,
	[Summary] [nvarchar](max) NULL,
	[Content] [nvarchar](max) NOT NULL,
	[FeaturedImage] [nvarchar](max) NULL,
	[Category] [nvarchar](max) NOT NULL,
	[Author] [nvarchar](max) NOT NULL,
	[PublishedDate] [datetime2](7) NOT NULL,
	[Status] [nvarchar](max) NOT NULL,
	[ViewsCount] [int] NOT NULL,
	[IsActive] [bit] NOT NULL,
	[CreatedAt] [datetime2](7) NOT NULL,
	[UpdatedAt] [datetime2](7) NULL,
 CONSTRAINT [PK_News] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[Notifications]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[Notifications](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[UserId] [int] NULL,
	[Title] [nvarchar](max) NOT NULL,
	[Message] [nvarchar](max) NOT NULL,
	[Type] [nvarchar](max) NOT NULL,
	[TargetUrl] [nvarchar](max) NULL,
	[IsRead] [bit] NOT NULL,
	[CreatedAt] [datetime2](7) NOT NULL,
 CONSTRAINT [PK_Notifications] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[Partnerships]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[Partnerships](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[MatchId] [int] NULL,
	[InningsId] [int] NOT NULL,
	[WicketNumber] [int] NOT NULL,
	[Batsman1Id] [int] NULL,
	[Player1Name] [nvarchar](max) NOT NULL,
	[Player1Runs] [int] NOT NULL,
	[Batsman2Id] [int] NULL,
	[Player2Name] [nvarchar](max) NOT NULL,
	[Player2Runs] [int] NOT NULL,
	[PartnershipRuns] [int] NOT NULL,
	[Balls] [int] NOT NULL,
	[MatchId1] [int] NULL,
 CONSTRAINT [PK_Partnerships] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[PlayerAchievements]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[PlayerAchievements](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[PlayerId] [int] NOT NULL,
	[Title] [nvarchar](max) NOT NULL,
	[Description] [nvarchar](max) NULL,
	[AchievementDate] [datetime2](7) NULL,
	[Tournament] [nvarchar](max) NULL,
	[Image] [nvarchar](max) NULL,
	[Category] [nvarchar](max) NULL,
	[TournamentId] [int] NULL,
	[CreatedAt] [datetime2](7) NOT NULL,
	[UpdatedAt] [datetime2](7) NULL,
 CONSTRAINT [PK_PlayerAchievements] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[PlayerCareerStats]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[PlayerCareerStats](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[PlayerId] [int] NOT NULL,
	[Format] [nvarchar](450) NOT NULL,
	[Matches] [int] NOT NULL,
	[Innings] [int] NOT NULL,
	[NotOuts] [int] NOT NULL,
	[Runs] [int] NOT NULL,
	[HighestScore] [int] NOT NULL,
	[IsHighestScoreNotOut] [bit] NOT NULL,
	[BattingAverage] [decimal](18, 2) NOT NULL,
	[BallsFaced] [int] NOT NULL,
	[BattingStrikeRate] [decimal](18, 2) NOT NULL,
	[Hundreds] [int] NOT NULL,
	[Fifties] [int] NOT NULL,
	[Fours] [int] NOT NULL,
	[Sixes] [int] NOT NULL,
	[BowlingInnings] [int] NOT NULL,
	[OversBowled] [decimal](18, 2) NOT NULL,
	[Maidens] [int] NOT NULL,
	[RunsConceded] [int] NOT NULL,
	[Wickets] [int] NOT NULL,
	[BestBowlingMatch] [nvarchar](max) NULL,
	[BowlingAverage] [decimal](18, 2) NOT NULL,
	[EconomyRate] [decimal](18, 2) NOT NULL,
	[BowlingStrikeRate] [decimal](18, 2) NOT NULL,
	[FourWickets] [int] NOT NULL,
	[FiveWickets] [int] NOT NULL,
	[TenWickets] [int] NOT NULL,
	[Catches] [int] NOT NULL,
	[Stumpings] [int] NOT NULL,
	[RunOuts] [int] NOT NULL,
	[UpdatedAt] [datetime2](7) NOT NULL,
 CONSTRAINT [PK_PlayerCareerStats] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[PlayerRankings]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[PlayerRankings](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[PlayerId] [int] NOT NULL,
	[Category] [nvarchar](max) NOT NULL,
	[Format] [nvarchar](max) NOT NULL,
	[Rank] [int] NOT NULL,
	[Rating] [int] NOT NULL,
	[PreviousRank] [int] NULL,
	[UpdatedAt] [datetime2](7) NOT NULL,
 CONSTRAINT [PK_PlayerRankings] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[Players]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[Players](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[FullName] [nvarchar](max) NOT NULL,
	[ShortName] [nvarchar](max) NULL,
	[DisplayName] [nvarchar](max) NOT NULL,
	[DateOfBirth] [datetime2](7) NULL,
	[Nationality] [nvarchar](max) NOT NULL,
	[CountryId] [int] NULL,
	[CurrentTeamId] [int] NULL,
	[ProfileImage] [nvarchar](max) NULL,
	[BannerImage] [nvarchar](max) NULL,
	[PlayingRole] [nvarchar](max) NOT NULL,
	[BattingStyle] [nvarchar](max) NOT NULL,
	[BowlingStyle] [nvarchar](max) NOT NULL,
	[JerseyNumber] [int] NULL,
	[DebutDate] [datetime2](7) NULL,
	[RetirementDate] [datetime2](7) NULL,
	[IsRetired] [bit] NOT NULL,
	[IsActive] [bit] NOT NULL,
	[Biography] [nvarchar](max) NULL,
	[CreatedAt] [datetime2](7) NOT NULL,
	[UpdatedAt] [datetime2](7) NULL,
 CONSTRAINT [PK_Players] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[PlayerTeams]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[PlayerTeams](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[PlayerId] [int] NOT NULL,
	[TeamId] [int] NOT NULL,
	[StartDate] [datetime2](7) NULL,
	[EndDate] [datetime2](7) NULL,
	[IsCurrentTeam] [bit] NOT NULL,
 CONSTRAINT [PK_PlayerTeams] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Object:  Table [dbo].[RefreshTokens]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[RefreshTokens](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[UserId] [int] NOT NULL,
	[Token] [nvarchar](max) NOT NULL,
	[ExpiresAt] [datetime2](7) NOT NULL,
	[IsRevoked] [bit] NOT NULL,
	[CreatedAt] [datetime2](7) NOT NULL,
 CONSTRAINT [PK_RefreshTokens] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[Teams]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[Teams](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[TeamName] [nvarchar](max) NOT NULL,
	[ShortName] [nvarchar](max) NOT NULL,
	[CountryId] [int] NULL,
	[TeamLogo] [nvarchar](max) NULL,
	[BannerImage] [nvarchar](max) NULL,
	[TeamType] [nvarchar](max) NOT NULL,
	[FoundedYear] [int] NULL,
	[Captain] [nvarchar](max) NULL,
	[Coach] [nvarchar](max) NULL,
	[HomeGround] [nvarchar](max) NULL,
	[Description] [nvarchar](max) NULL,
	[IsActive] [bit] NOT NULL,
	[CreatedAt] [datetime2](7) NOT NULL,
	[UpdatedAt] [datetime2](7) NULL,
 CONSTRAINT [PK_Teams] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[Tournaments]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[Tournaments](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[TournamentName] [nvarchar](max) NOT NULL,
	[ShortName] [nvarchar](max) NOT NULL,
	[TournamentType] [nvarchar](max) NOT NULL,
	[Format] [nvarchar](max) NOT NULL,
	[CountryId] [int] NULL,
	[StartDate] [datetime2](7) NULL,
	[EndDate] [datetime2](7) NULL,
	[Logo] [nvarchar](max) NULL,
	[BannerImage] [nvarchar](max) NULL,
	[Description] [nvarchar](max) NULL,
	[Season] [nvarchar](max) NOT NULL,
	[IsActive] [bit] NOT NULL,
	[CreatedAt] [datetime2](7) NOT NULL,
	[UpdatedAt] [datetime2](7) NULL,
 CONSTRAINT [PK_Tournaments] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[TournamentTeams]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[TournamentTeams](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[TournamentId] [int] NOT NULL,
	[TeamId] [int] NOT NULL,
	[GroupName] [nvarchar](max) NULL,
	[Points] [int] NOT NULL,
	[MatchesPlayed] [int] NOT NULL,
	[Won] [int] NOT NULL,
	[Lost] [int] NOT NULL,
	[Tied] [int] NOT NULL,
	[NoResult] [int] NOT NULL,
	[NetRunRate] [decimal](18, 2) NOT NULL,
 CONSTRAINT [PK_TournamentTeams] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[Users]    Script Date: 10/1/2026 5:37:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[Users](
	[Id] [int] IDENTITY(1,1) NOT NULL,
	[Name] [nvarchar](max) NOT NULL,
	[Email] [nvarchar](450) NOT NULL,
	[Phone] [nvarchar](max) NULL,
	[PasswordHash] [nvarchar](max) NOT NULL,
	[Role] [nvarchar](max) NOT NULL,
	[ProfileImage] [nvarchar](max) NULL,
	[IsActive] [bit] NOT NULL,
	[CreatedAt] [datetime2](7) NOT NULL,
	[UpdatedAt] [datetime2](7) NULL,
 CONSTRAINT [PK_Users] PRIMARY KEY CLUSTERED 
(
	[Id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
ALTER TABLE [dbo].[AuditLogs]  WITH CHECK ADD  CONSTRAINT [FK_AuditLogs_Users_UserId] FOREIGN KEY([UserId])
REFERENCES [dbo].[Users] ([Id])
ON DELETE SET NULL
GO
ALTER TABLE [dbo].[AuditLogs] CHECK CONSTRAINT [FK_AuditLogs_Users_UserId]
GO
ALTER TABLE [dbo].[BallByBalls]  WITH CHECK ADD  CONSTRAINT [FK_BallByBalls_Matches_MatchId] FOREIGN KEY([MatchId])
REFERENCES [dbo].[Matches] ([Id])
GO
ALTER TABLE [dbo].[BallByBalls] CHECK CONSTRAINT [FK_BallByBalls_Matches_MatchId]
GO
ALTER TABLE [dbo].[BallByBalls]  WITH CHECK ADD  CONSTRAINT [FK_BallByBalls_Matches_MatchId1] FOREIGN KEY([MatchId1])
REFERENCES [dbo].[Matches] ([Id])
GO
ALTER TABLE [dbo].[BallByBalls] CHECK CONSTRAINT [FK_BallByBalls_Matches_MatchId1]
GO
ALTER TABLE [dbo].[BallByBalls]  WITH CHECK ADD  CONSTRAINT [FK_BallByBalls_MatchInnings_InningsId] FOREIGN KEY([InningsId])
REFERENCES [dbo].[MatchInnings] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[BallByBalls] CHECK CONSTRAINT [FK_BallByBalls_MatchInnings_InningsId]
GO
ALTER TABLE [dbo].[BallByBalls]  WITH CHECK ADD  CONSTRAINT [FK_BallByBalls_Players_BatsmanId] FOREIGN KEY([BatsmanId])
REFERENCES [dbo].[Players] ([Id])
GO
ALTER TABLE [dbo].[BallByBalls] CHECK CONSTRAINT [FK_BallByBalls_Players_BatsmanId]
GO
ALTER TABLE [dbo].[BallByBalls]  WITH CHECK ADD  CONSTRAINT [FK_BallByBalls_Players_BowlerId] FOREIGN KEY([BowlerId])
REFERENCES [dbo].[Players] ([Id])
GO
ALTER TABLE [dbo].[BallByBalls] CHECK CONSTRAINT [FK_BallByBalls_Players_BowlerId]
GO
ALTER TABLE [dbo].[BallByBalls]  WITH CHECK ADD  CONSTRAINT [FK_BallByBalls_Players_NonStrikerId] FOREIGN KEY([NonStrikerId])
REFERENCES [dbo].[Players] ([Id])
GO
ALTER TABLE [dbo].[BallByBalls] CHECK CONSTRAINT [FK_BallByBalls_Players_NonStrikerId]
GO
ALTER TABLE [dbo].[BallByBalls]  WITH CHECK ADD  CONSTRAINT [FK_BallByBalls_Players_OutPlayerId] FOREIGN KEY([OutPlayerId])
REFERENCES [dbo].[Players] ([Id])
GO
ALTER TABLE [dbo].[BallByBalls] CHECK CONSTRAINT [FK_BallByBalls_Players_OutPlayerId]
GO
ALTER TABLE [dbo].[BattingPerformances]  WITH CHECK ADD  CONSTRAINT [FK_BattingPerformances_Matches_MatchId] FOREIGN KEY([MatchId])
REFERENCES [dbo].[Matches] ([Id])
GO
ALTER TABLE [dbo].[BattingPerformances] CHECK CONSTRAINT [FK_BattingPerformances_Matches_MatchId]
GO
ALTER TABLE [dbo].[BattingPerformances]  WITH CHECK ADD  CONSTRAINT [FK_BattingPerformances_Matches_MatchId1] FOREIGN KEY([MatchId1])
REFERENCES [dbo].[Matches] ([Id])
GO
ALTER TABLE [dbo].[BattingPerformances] CHECK CONSTRAINT [FK_BattingPerformances_Matches_MatchId1]
GO
ALTER TABLE [dbo].[BattingPerformances]  WITH CHECK ADD  CONSTRAINT [FK_BattingPerformances_MatchInnings_InningsId] FOREIGN KEY([InningsId])
REFERENCES [dbo].[MatchInnings] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[BattingPerformances] CHECK CONSTRAINT [FK_BattingPerformances_MatchInnings_InningsId]
GO
ALTER TABLE [dbo].[BattingPerformances]  WITH CHECK ADD  CONSTRAINT [FK_BattingPerformances_Players_BowlerId] FOREIGN KEY([BowlerId])
REFERENCES [dbo].[Players] ([Id])
GO
ALTER TABLE [dbo].[BattingPerformances] CHECK CONSTRAINT [FK_BattingPerformances_Players_BowlerId]
GO
ALTER TABLE [dbo].[BattingPerformances]  WITH CHECK ADD  CONSTRAINT [FK_BattingPerformances_Players_FielderId] FOREIGN KEY([FielderId])
REFERENCES [dbo].[Players] ([Id])
GO
ALTER TABLE [dbo].[BattingPerformances] CHECK CONSTRAINT [FK_BattingPerformances_Players_FielderId]
GO
ALTER TABLE [dbo].[BattingPerformances]  WITH CHECK ADD  CONSTRAINT [FK_BattingPerformances_Players_PlayerId] FOREIGN KEY([PlayerId])
REFERENCES [dbo].[Players] ([Id])
GO
ALTER TABLE [dbo].[BattingPerformances] CHECK CONSTRAINT [FK_BattingPerformances_Players_PlayerId]
GO
ALTER TABLE [dbo].[BowlingPerformances]  WITH CHECK ADD  CONSTRAINT [FK_BowlingPerformances_Matches_MatchId] FOREIGN KEY([MatchId])
REFERENCES [dbo].[Matches] ([Id])
GO
ALTER TABLE [dbo].[BowlingPerformances] CHECK CONSTRAINT [FK_BowlingPerformances_Matches_MatchId]
GO
ALTER TABLE [dbo].[BowlingPerformances]  WITH CHECK ADD  CONSTRAINT [FK_BowlingPerformances_Matches_MatchId1] FOREIGN KEY([MatchId1])
REFERENCES [dbo].[Matches] ([Id])
GO
ALTER TABLE [dbo].[BowlingPerformances] CHECK CONSTRAINT [FK_BowlingPerformances_Matches_MatchId1]
GO
ALTER TABLE [dbo].[BowlingPerformances]  WITH CHECK ADD  CONSTRAINT [FK_BowlingPerformances_MatchInnings_InningsId] FOREIGN KEY([InningsId])
REFERENCES [dbo].[MatchInnings] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[BowlingPerformances] CHECK CONSTRAINT [FK_BowlingPerformances_MatchInnings_InningsId]
GO
ALTER TABLE [dbo].[BowlingPerformances]  WITH CHECK ADD  CONSTRAINT [FK_BowlingPerformances_Players_PlayerId] FOREIGN KEY([PlayerId])
REFERENCES [dbo].[Players] ([Id])
GO
ALTER TABLE [dbo].[BowlingPerformances] CHECK CONSTRAINT [FK_BowlingPerformances_Players_PlayerId]
GO
ALTER TABLE [dbo].[CricketRecords]  WITH CHECK ADD  CONSTRAINT [FK_CricketRecords_Players_PlayerId] FOREIGN KEY([PlayerId])
REFERENCES [dbo].[Players] ([Id])
ON DELETE SET NULL
GO
ALTER TABLE [dbo].[CricketRecords] CHECK CONSTRAINT [FK_CricketRecords_Players_PlayerId]
GO
ALTER TABLE [dbo].[CricketRecords]  WITH CHECK ADD  CONSTRAINT [FK_CricketRecords_Teams_TeamId] FOREIGN KEY([TeamId])
REFERENCES [dbo].[Teams] ([Id])
ON DELETE SET NULL
GO
ALTER TABLE [dbo].[CricketRecords] CHECK CONSTRAINT [FK_CricketRecords_Teams_TeamId]
GO
ALTER TABLE [dbo].[FavoritePlayers]  WITH CHECK ADD  CONSTRAINT [FK_FavoritePlayers_Players_PlayerId] FOREIGN KEY([PlayerId])
REFERENCES [dbo].[Players] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[FavoritePlayers] CHECK CONSTRAINT [FK_FavoritePlayers_Players_PlayerId]
GO
ALTER TABLE [dbo].[FavoritePlayers]  WITH CHECK ADD  CONSTRAINT [FK_FavoritePlayers_Players_PlayerId1] FOREIGN KEY([PlayerId1])
REFERENCES [dbo].[Players] ([Id])
GO
ALTER TABLE [dbo].[FavoritePlayers] CHECK CONSTRAINT [FK_FavoritePlayers_Players_PlayerId1]
GO
ALTER TABLE [dbo].[FavoritePlayers]  WITH CHECK ADD  CONSTRAINT [FK_FavoritePlayers_Users_UserId] FOREIGN KEY([UserId])
REFERENCES [dbo].[Users] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[FavoritePlayers] CHECK CONSTRAINT [FK_FavoritePlayers_Users_UserId]
GO
ALTER TABLE [dbo].[FieldingPerformances]  WITH CHECK ADD  CONSTRAINT [FK_FieldingPerformances_Matches_MatchId] FOREIGN KEY([MatchId])
REFERENCES [dbo].[Matches] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[FieldingPerformances] CHECK CONSTRAINT [FK_FieldingPerformances_Matches_MatchId]
GO
ALTER TABLE [dbo].[FieldingPerformances]  WITH CHECK ADD  CONSTRAINT [FK_FieldingPerformances_Matches_MatchId1] FOREIGN KEY([MatchId1])
REFERENCES [dbo].[Matches] ([Id])
GO
ALTER TABLE [dbo].[FieldingPerformances] CHECK CONSTRAINT [FK_FieldingPerformances_Matches_MatchId1]
GO
ALTER TABLE [dbo].[FieldingPerformances]  WITH CHECK ADD  CONSTRAINT [FK_FieldingPerformances_Players_PlayerId] FOREIGN KEY([PlayerId])
REFERENCES [dbo].[Players] ([Id])
GO
ALTER TABLE [dbo].[FieldingPerformances] CHECK CONSTRAINT [FK_FieldingPerformances_Players_PlayerId]
GO
ALTER TABLE [dbo].[FollowedPlayers]  WITH CHECK ADD  CONSTRAINT [FK_FollowedPlayers_Players_PlayerId] FOREIGN KEY([PlayerId])
REFERENCES [dbo].[Players] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[FollowedPlayers] CHECK CONSTRAINT [FK_FollowedPlayers_Players_PlayerId]
GO
ALTER TABLE [dbo].[FollowedPlayers]  WITH CHECK ADD  CONSTRAINT [FK_FollowedPlayers_Users_UserId] FOREIGN KEY([UserId])
REFERENCES [dbo].[Users] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[FollowedPlayers] CHECK CONSTRAINT [FK_FollowedPlayers_Users_UserId]
GO
ALTER TABLE [dbo].[HeroScores]  WITH CHECK ADD  CONSTRAINT [FK_HeroScores_Players_PlayerId] FOREIGN KEY([PlayerId])
REFERENCES [dbo].[Players] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[HeroScores] CHECK CONSTRAINT [FK_HeroScores_Players_PlayerId]
GO
ALTER TABLE [dbo].[Matches]  WITH CHECK ADD  CONSTRAINT [FK_Matches_Players_PlayerOfMatchId] FOREIGN KEY([PlayerOfMatchId])
REFERENCES [dbo].[Players] ([Id])
ON DELETE SET NULL
GO
ALTER TABLE [dbo].[Matches] CHECK CONSTRAINT [FK_Matches_Players_PlayerOfMatchId]
GO
ALTER TABLE [dbo].[Matches]  WITH CHECK ADD  CONSTRAINT [FK_Matches_Teams_Team1Id] FOREIGN KEY([Team1Id])
REFERENCES [dbo].[Teams] ([Id])
GO
ALTER TABLE [dbo].[Matches] CHECK CONSTRAINT [FK_Matches_Teams_Team1Id]
GO
ALTER TABLE [dbo].[Matches]  WITH CHECK ADD  CONSTRAINT [FK_Matches_Teams_Team2Id] FOREIGN KEY([Team2Id])
REFERENCES [dbo].[Teams] ([Id])
GO
ALTER TABLE [dbo].[Matches] CHECK CONSTRAINT [FK_Matches_Teams_Team2Id]
GO
ALTER TABLE [dbo].[Matches]  WITH CHECK ADD  CONSTRAINT [FK_Matches_Teams_TossWinnerTeamId] FOREIGN KEY([TossWinnerTeamId])
REFERENCES [dbo].[Teams] ([Id])
GO
ALTER TABLE [dbo].[Matches] CHECK CONSTRAINT [FK_Matches_Teams_TossWinnerTeamId]
GO
ALTER TABLE [dbo].[Matches]  WITH CHECK ADD  CONSTRAINT [FK_Matches_Teams_WinnerTeamId] FOREIGN KEY([WinnerTeamId])
REFERENCES [dbo].[Teams] ([Id])
GO
ALTER TABLE [dbo].[Matches] CHECK CONSTRAINT [FK_Matches_Teams_WinnerTeamId]
GO
ALTER TABLE [dbo].[Matches]  WITH CHECK ADD  CONSTRAINT [FK_Matches_Tournaments_TournamentId] FOREIGN KEY([TournamentId])
REFERENCES [dbo].[Tournaments] ([Id])
ON DELETE SET NULL
GO
ALTER TABLE [dbo].[Matches] CHECK CONSTRAINT [FK_Matches_Tournaments_TournamentId]
GO
ALTER TABLE [dbo].[MatchInnings]  WITH CHECK ADD  CONSTRAINT [FK_MatchInnings_Matches_MatchId] FOREIGN KEY([MatchId])
REFERENCES [dbo].[Matches] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[MatchInnings] CHECK CONSTRAINT [FK_MatchInnings_Matches_MatchId]
GO
ALTER TABLE [dbo].[MatchInnings]  WITH CHECK ADD  CONSTRAINT [FK_MatchInnings_Teams_BattingTeamId] FOREIGN KEY([BattingTeamId])
REFERENCES [dbo].[Teams] ([Id])
GO
ALTER TABLE [dbo].[MatchInnings] CHECK CONSTRAINT [FK_MatchInnings_Teams_BattingTeamId]
GO
ALTER TABLE [dbo].[MatchInnings]  WITH CHECK ADD  CONSTRAINT [FK_MatchInnings_Teams_BowlingTeamId] FOREIGN KEY([BowlingTeamId])
REFERENCES [dbo].[Teams] ([Id])
GO
ALTER TABLE [dbo].[MatchInnings] CHECK CONSTRAINT [FK_MatchInnings_Teams_BowlingTeamId]
GO
ALTER TABLE [dbo].[Notifications]  WITH CHECK ADD  CONSTRAINT [FK_Notifications_Users_UserId] FOREIGN KEY([UserId])
REFERENCES [dbo].[Users] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[Notifications] CHECK CONSTRAINT [FK_Notifications_Users_UserId]
GO
ALTER TABLE [dbo].[Partnerships]  WITH CHECK ADD  CONSTRAINT [FK_Partnerships_Matches_MatchId] FOREIGN KEY([MatchId])
REFERENCES [dbo].[Matches] ([Id])
GO
ALTER TABLE [dbo].[Partnerships] CHECK CONSTRAINT [FK_Partnerships_Matches_MatchId]
GO
ALTER TABLE [dbo].[Partnerships]  WITH CHECK ADD  CONSTRAINT [FK_Partnerships_Matches_MatchId1] FOREIGN KEY([MatchId1])
REFERENCES [dbo].[Matches] ([Id])
GO
ALTER TABLE [dbo].[Partnerships] CHECK CONSTRAINT [FK_Partnerships_Matches_MatchId1]
GO
ALTER TABLE [dbo].[Partnerships]  WITH CHECK ADD  CONSTRAINT [FK_Partnerships_MatchInnings_InningsId] FOREIGN KEY([InningsId])
REFERENCES [dbo].[MatchInnings] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[Partnerships] CHECK CONSTRAINT [FK_Partnerships_MatchInnings_InningsId]
GO
ALTER TABLE [dbo].[Partnerships]  WITH CHECK ADD  CONSTRAINT [FK_Partnerships_Players_Batsman1Id] FOREIGN KEY([Batsman1Id])
REFERENCES [dbo].[Players] ([Id])
GO
ALTER TABLE [dbo].[Partnerships] CHECK CONSTRAINT [FK_Partnerships_Players_Batsman1Id]
GO
ALTER TABLE [dbo].[Partnerships]  WITH CHECK ADD  CONSTRAINT [FK_Partnerships_Players_Batsman2Id] FOREIGN KEY([Batsman2Id])
REFERENCES [dbo].[Players] ([Id])
GO
ALTER TABLE [dbo].[Partnerships] CHECK CONSTRAINT [FK_Partnerships_Players_Batsman2Id]
GO
ALTER TABLE [dbo].[PlayerAchievements]  WITH CHECK ADD  CONSTRAINT [FK_PlayerAchievements_Players_PlayerId] FOREIGN KEY([PlayerId])
REFERENCES [dbo].[Players] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[PlayerAchievements] CHECK CONSTRAINT [FK_PlayerAchievements_Players_PlayerId]
GO
ALTER TABLE [dbo].[PlayerAchievements]  WITH CHECK ADD  CONSTRAINT [FK_PlayerAchievements_Tournaments_TournamentId] FOREIGN KEY([TournamentId])
REFERENCES [dbo].[Tournaments] ([Id])
GO
ALTER TABLE [dbo].[PlayerAchievements] CHECK CONSTRAINT [FK_PlayerAchievements_Tournaments_TournamentId]
GO
ALTER TABLE [dbo].[PlayerCareerStats]  WITH CHECK ADD  CONSTRAINT [FK_PlayerCareerStats_Players_PlayerId] FOREIGN KEY([PlayerId])
REFERENCES [dbo].[Players] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[PlayerCareerStats] CHECK CONSTRAINT [FK_PlayerCareerStats_Players_PlayerId]
GO
ALTER TABLE [dbo].[PlayerRankings]  WITH CHECK ADD  CONSTRAINT [FK_PlayerRankings_Players_PlayerId] FOREIGN KEY([PlayerId])
REFERENCES [dbo].[Players] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[PlayerRankings] CHECK CONSTRAINT [FK_PlayerRankings_Players_PlayerId]
GO
ALTER TABLE [dbo].[Players]  WITH CHECK ADD  CONSTRAINT [FK_Players_Countries_CountryId] FOREIGN KEY([CountryId])
REFERENCES [dbo].[Countries] ([Id])
ON DELETE SET NULL
GO
ALTER TABLE [dbo].[Players] CHECK CONSTRAINT [FK_Players_Countries_CountryId]
GO
ALTER TABLE [dbo].[Players]  WITH CHECK ADD  CONSTRAINT [FK_Players_Teams_CurrentTeamId] FOREIGN KEY([CurrentTeamId])
REFERENCES [dbo].[Teams] ([Id])
ON DELETE SET NULL
GO
ALTER TABLE [dbo].[Players] CHECK CONSTRAINT [FK_Players_Teams_CurrentTeamId]
GO
ALTER TABLE [dbo].[PlayerTeams]  WITH CHECK ADD  CONSTRAINT [FK_PlayerTeams_Players_PlayerId] FOREIGN KEY([PlayerId])
REFERENCES [dbo].[Players] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[PlayerTeams] CHECK CONSTRAINT [FK_PlayerTeams_Players_PlayerId]
GO
ALTER TABLE [dbo].[PlayerTeams]  WITH CHECK ADD  CONSTRAINT [FK_PlayerTeams_Teams_TeamId] FOREIGN KEY([TeamId])
REFERENCES [dbo].[Teams] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[PlayerTeams] CHECK CONSTRAINT [FK_PlayerTeams_Teams_TeamId]
GO
ALTER TABLE [dbo].[RefreshTokens]  WITH CHECK ADD  CONSTRAINT [FK_RefreshTokens_Users_UserId] FOREIGN KEY([UserId])
REFERENCES [dbo].[Users] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[RefreshTokens] CHECK CONSTRAINT [FK_RefreshTokens_Users_UserId]
GO
ALTER TABLE [dbo].[Teams]  WITH CHECK ADD  CONSTRAINT [FK_Teams_Countries_CountryId] FOREIGN KEY([CountryId])
REFERENCES [dbo].[Countries] ([Id])
GO
ALTER TABLE [dbo].[Teams] CHECK CONSTRAINT [FK_Teams_Countries_CountryId]
GO
ALTER TABLE [dbo].[Tournaments]  WITH CHECK ADD  CONSTRAINT [FK_Tournaments_Countries_CountryId] FOREIGN KEY([CountryId])
REFERENCES [dbo].[Countries] ([Id])
GO
ALTER TABLE [dbo].[Tournaments] CHECK CONSTRAINT [FK_Tournaments_Countries_CountryId]
GO
ALTER TABLE [dbo].[TournamentTeams]  WITH CHECK ADD  CONSTRAINT [FK_TournamentTeams_Teams_TeamId] FOREIGN KEY([TeamId])
REFERENCES [dbo].[Teams] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[TournamentTeams] CHECK CONSTRAINT [FK_TournamentTeams_Teams_TeamId]
GO
ALTER TABLE [dbo].[TournamentTeams]  WITH CHECK ADD  CONSTRAINT [FK_TournamentTeams_Tournaments_TournamentId] FOREIGN KEY([TournamentId])
REFERENCES [dbo].[Tournaments] ([Id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[TournamentTeams] CHECK CONSTRAINT [FK_TournamentTeams_Tournaments_TournamentId]
GO
