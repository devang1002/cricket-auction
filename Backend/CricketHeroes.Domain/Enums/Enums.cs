namespace CricketHeroes.Domain.Enums
{
    public enum UserRole
    {
        SuperAdmin = 1,
        Admin = 2,
        ContentManager = 3,
        User = 4
    }

    public enum PlayingRole
    {
        Batsman = 1,
        Bowler = 2,
        AllRounder = 3,
        WicketKeeper = 4
    }

    public enum BattingStyle
    {
        RightHand = 1,
        LeftHand = 2
    }

    public enum BowlingStyle
    {
        None = 0,
        RightArmFast = 1,
        LeftArmFast = 2,
        RightArmMedium = 3,
        LeftArmMedium = 4,
        RightArmOffSpin = 5,
        RightArmLegSpin = 6,
        LeftArmOrthodox = 7,
        LeftArmChinaman = 8
    }

    public enum TeamType
    {
        International = 1,
        Franchise = 2,
        Domestic = 3
    }

    public enum TournamentType
    {
        ICC = 1,
        League = 2,
        Bilateral = 3,
        Domestic = 4
    }

    public enum MatchType
    {
        Test = 1,
        ODI = 2,
        T20 = 3,
        T20I = 4,
        Domestic = 5,
        League = 6,
        Final = 7,
        SemiFinal = 8
    }

    public enum MatchStatus
    {
        Upcoming = 1,
        Live = 2,
        Completed = 3,
        Abandoned = 4,
        Postponed = 5
    }

    public enum MatchFormat
    {
        TEST = 1,
        ODI = 2,
        T20 = 3,
        T20I = 4
    }

    public enum RankingCategory
    {
        Batting = 1,
        Bowling = 2,
        AllRounder = 3
    }

    public enum DismissalType
    {
        NotOut = 0,
        Bowled = 1,
        Caught = 2,
        LBW = 3,
        RunOut = 4,
        Stumped = 5,
        HitWicket = 6,
        HandledBall = 7,
        ObstructingField = 8,
        TimedOut = 9,
        RetiredHurt = 10
    }

    public enum ExtraType
    {
        None = 0,
        Wide = 1,
        NoBall = 2,
        Bye = 3,
        LegBye = 4,
        Penalty = 5
    }

    public enum NewsCategory
    {
        International = 1,
        IPL = 2,
        ODI = 3,
        Test = 4,
        T20 = 5,
        Player = 6,
        Team = 7,
        Tournament = 8
    }

    public enum NotificationType
    {
        General = 1,
        MatchStart = 2,
        MatchCompleted = 3,
        Achievement = 4,
        PlayerFollowed = 5,
        NewsPublished = 6
    }
}
