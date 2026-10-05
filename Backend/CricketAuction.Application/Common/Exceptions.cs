using System;
using System.Collections.Generic;

namespace CricketAuction.Application.Common
{
    public class AppException : Exception
    {
        public int StatusCode { get; }
        public List<string> Errors { get; } = new List<string>();

        public AppException(string message, int statusCode = 400, List<string>? errors = null) : base(message)
        {
            StatusCode = statusCode;
            if (errors != null)
            {
                Errors = errors;
            }
        }
    }

    public class NotFoundException : AppException
    {
        public NotFoundException(string name, object key)
            : base($"Entity \"{name}\" ({key}) was not found.", 404)
        {
        }

        public NotFoundException(string message) : base(message, 404)
        {
        }
    }

    public class BadRequestException : AppException
    {
        public BadRequestException(string message) : base(message, 400)
        {
        }

        public BadRequestException(string message, List<string> errors) : base(message, 400, errors)
        {
        }
    }

    public class ValidationException : AppException
    {
        public ValidationException(List<string> errors) : base("One or more validation failures have occurred.", 400, errors)
        {
        }

        public ValidationException(string propertyName, string errorMessage) 
            : base("Validation failure occurred.", 400, new List<string> { $"{propertyName}: {errorMessage}" })
        {
        }
    }

    public class UnauthorizedException : AppException
    {
        public UnauthorizedException(string message = "You are not authorized to perform this action.") : base(message, 401)
        {
        }
    }

    public class ForbiddenException : AppException
    {
        public ForbiddenException(string message = "You do not have permission to access this resource.") : base(message, 403)
        {
        }
    }

    public class AuctionException : AppException
    {
        public AuctionException(string message) : base(message, 400)
        {
        }
    }
}
