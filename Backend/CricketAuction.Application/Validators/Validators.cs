using FluentValidation;
using CricketAuction.Application.DTOs.Auth;
using CricketAuction.Application.DTOs.Bidding;
using CricketAuction.Application.DTOs.Player;
using CricketAuction.Application.DTOs.SeasonAndAuction;
using CricketAuction.Application.DTOs.Team;

namespace CricketAuction.Application.Validators
{
    public class LoginRequestValidator : AbstractValidator<LoginRequestDto>
    {
        public LoginRequestValidator()
        {
            RuleFor(x => x.UsernameOrEmail).NotEmpty().WithMessage("Username or email is required.");
            RuleFor(x => x.Password).NotEmpty().WithMessage("Password is required.");
        }
    }

    public class RegisterUserValidator : AbstractValidator<RegisterUserDto>
    {
        public RegisterUserValidator()
        {
            RuleFor(x => x.Username).NotEmpty().MinimumLength(3).MaximumLength(50);
            RuleFor(x => x.Email).NotEmpty().EmailAddress();
            RuleFor(x => x.Password).NotEmpty().MinimumLength(6);
            RuleFor(x => x.FullName).NotEmpty().MaximumLength(100);
        }
    }

    public class CreateSeasonValidator : AbstractValidator<CreateSeasonDto>
    {
        public CreateSeasonValidator()
        {
            RuleFor(x => x.Name).NotEmpty().MaximumLength(150);
            RuleFor(x => x.Code).NotEmpty().MaximumLength(20);
            RuleFor(x => x.StartDate).NotEmpty();
            RuleFor(x => x.EndDate).GreaterThan(x => x.StartDate).WithMessage("End date must be after start date.");
        }
    }

    public class CreateAuctionValidator : AbstractValidator<CreateAuctionDto>
    {
        public CreateAuctionValidator()
        {
            RuleFor(x => x.SeasonId).GreaterThan(0).WithMessage("Season ID is required.");
            RuleFor(x => x.Name).NotEmpty().MaximumLength(150);
            RuleFor(x => x.StartDate).NotEmpty();
        }
    }

    public class CreateTeamValidator : AbstractValidator<CreateTeamDto>
    {
        public CreateTeamValidator()
        {
            RuleFor(x => x.SeasonId).GreaterThan(0);
            RuleFor(x => x.TeamName).NotEmpty().MaximumLength(100);
            RuleFor(x => x.ShortCode).NotEmpty().MaximumLength(10);
            RuleFor(x => x.OwnerName).NotEmpty().MaximumLength(100);
            RuleFor(x => x.ManagerName).NotEmpty().MaximumLength(100);
            RuleFor(x => x.HomeCity).NotEmpty().MaximumLength(100);
            RuleFor(x => x.InitialPurse).GreaterThan(0).WithMessage("Initial purse must be greater than zero.");
            RuleFor(x => x.MinSquadSize).GreaterThan(0);
            RuleFor(x => x.MaxSquadSize).GreaterThanOrEqualTo(x => x.MinSquadSize);
        }
    }

    public class CreatePlayerValidator : AbstractValidator<CreatePlayerDto>
    {
        public CreatePlayerValidator()
        {
            RuleFor(x => x.FirstName).NotEmpty().MaximumLength(50);
            RuleFor(x => x.LastName).NotEmpty().MaximumLength(50);
            RuleFor(x => x.DisplayName).NotEmpty().MaximumLength(100);
            RuleFor(x => x.Nationality).NotEmpty().MaximumLength(50);
            RuleFor(x => x.Country).NotEmpty().MaximumLength(50);
        }
    }

    public class PlaceBidValidator : AbstractValidator<PlaceBidRequestDto>
    {
        public PlaceBidValidator()
        {
            RuleFor(x => x.AuctionId).GreaterThan(0);
            RuleFor(x => x.PlayerId).GreaterThan(0);
            RuleFor(x => x.BidAmount).GreaterThan(0).WithMessage("Bid amount must be greater than 0.");
        }
    }

    public class RegisterPlayerValidator : AbstractValidator<RegisterPlayerDto>
    {
        public RegisterPlayerValidator()
        {
            RuleFor(x => x.AuctionId).GreaterThan(0);
            RuleFor(x => x.PlayerId).GreaterThan(0);
            RuleFor(x => x.CategoryId).GreaterThan(0);
        }
    }
}
