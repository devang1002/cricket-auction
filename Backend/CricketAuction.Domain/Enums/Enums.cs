namespace CricketAuction.Domain.Enums
{
    public enum UserRoleType
    {
        SuperAdmin = 1,
        Admin = 2,
        Auctioneer = 3,
        TeamManager = 4,
        Viewer = 5,
        MatchOrganizer = 6
    }

    public enum SeasonStatus
    {
        Draft = 1,
        Upcoming = 2,
        Active = 3,
        Completed = 4,
        Archived = 5
    }

    public enum AuctionStatus
    {
        Draft = 1,
        Scheduled = 2,
        RegistrationOpen = 3,
        RegistrationClosed = 4,
        Ready = 5,
        Live = 6,
        Paused = 7,
        Completed = 8,
        Cancelled = 9
    }

    public enum AuctionType
    {
        MegaAuction = 1,
        MiniAuction = 2,
        ReplacementAuction = 3,
        SpecialAuction = 4
    }

    public enum PlayerType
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
        RightArmFast = 1,
        LeftArmFast = 2,
        RightArmMedium = 3,
        LeftArmMedium = 4,
        RightArmSpin = 5,
        LeftArmSpin = 6,
        None = 7
    }

    public enum RegistrationStatus
    {
        Pending = 1,
        Approved = 2,
        Rejected = 3,
        Withdrawn = 4
    }

    public enum PlayerAuctionStatus
    {
        Pending = 1,
        Queued = 2,
        InAuction = 3,
        Sold = 4,
        Unsold = 5,
        Withdrawn = 6,
        Skipped = 7,
        ReAuction = 8
    }

    public enum TransactionType
    {
        InitialAllocation = 1,
        Retention = 2,
        PlayerPurchase = 3,
        PlayerRelease = 4,
        Refund = 5,
        Adjustment = 6,
        Penalty = 7,
        Bonus = 8
    }

    public enum AuctionResultType
    {
        Sold = 1,
        Unsold = 2,
        Withdrawn = 3,
        Skipped = 4
    }

    public enum NotificationType
    {
        BidPlaced = 1,
        OutBid = 2,
        PlayerSold = 3,
        PlayerUnsold = 4,
        AuctionStarted = 5,
        AuctionPaused = 6,
        AuctionResumed = 7,
        AuctionCompleted = 8,
        PurseWarning = 9,
        SquadLimitWarning = 10,
        PlayerUpForAuction = 11,
        General = 12
    }

    public enum RetentionStatus
    {
        Pending = 1,
        Approved = 2,
        Rejected = 3
    }

    public enum ReleaseStatus
    {
        Pending = 1,
        Approved = 2,
        Rejected = 3
    }
}
