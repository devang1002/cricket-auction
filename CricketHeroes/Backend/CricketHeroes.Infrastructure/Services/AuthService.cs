using System;
using System.Collections.Generic;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;
using CricketHeroes.Application.Common;
using CricketHeroes.Application.DTOs;
using CricketHeroes.Application.Interfaces;
using CricketHeroes.Domain.Entities;

namespace CricketHeroes.Infrastructure.Services
{
    public class AuthService : IAuthService
    {
        private readonly IUnitOfWork _uow;
        private readonly IConfiguration _config;
        private readonly IAuditLogService _auditLog;

        public AuthService(IUnitOfWork uow, IConfiguration config, IAuditLogService auditLog)
        {
            _uow = uow;
            _config = config;
            _auditLog = auditLog;
        }

        public async Task<ApiResponse<AuthResponseDto>> RegisterAsync(RegisterDto request, CancellationToken ct = default)
        {
            var userRepo = _uow.Repository<User>();
            var existing = await userRepo.FirstOrDefaultAsync(u => u.Email.ToLower() == request.Email.ToLower(), ct);
            if (existing != null)
            {
                return ApiResponse<AuthResponseDto>.Fail("A user with this email address already exists.");
            }

            var user = new User
            {
                Name = request.Name.Trim(),
                Email = request.Email.Trim().ToLower(),
                Phone = request.Phone?.Trim(),
                PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),
                Role = string.IsNullOrWhiteSpace(request.Role) ? "User" : request.Role,
                IsActive = true,
                CreatedAt = DateTime.UtcNow
            };

            await userRepo.AddAsync(user, ct);
            await _uow.SaveChangesAsync(ct);

            var token = GenerateJwtToken(user);
            var refreshToken = GenerateRefreshToken();
            
            var rt = new RefreshToken
            {
                UserId = user.Id,
                Token = refreshToken,
                ExpiresAt = DateTime.UtcNow.AddDays(7),
                CreatedAt = DateTime.UtcNow
            };
            await _uow.Repository<RefreshToken>().AddAsync(rt, ct);
            await _uow.SaveChangesAsync(ct);

            await _auditLog.LogActionAsync(user.Id, "Register", "Auth", user.Id.ToString(), null, $"User registered with role {user.Role}", null, ct);

            return ApiResponse<AuthResponseDto>.Ok(new AuthResponseDto
            {
                UserId = user.Id,
                Name = user.Name,
                Email = user.Email,
                Role = user.Role,
                ProfileImage = user.ProfileImage,
                AccessToken = token,
                RefreshToken = refreshToken,
                ExpiresAt = DateTime.UtcNow.AddHours(24)
            }, "User registered successfully");
        }

        public async Task<ApiResponse<AuthResponseDto>> LoginAsync(LoginDto request, string? ipAddress, CancellationToken ct = default)
        {
            var userRepo = _uow.Repository<User>();
            var user = await userRepo.Query(asNoTracking: false)
                .Include(u => u.RefreshTokens)
                .FirstOrDefaultAsync(u => u.Email.ToLower() == request.Email.ToLower(), ct);

            if (user == null || !BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
            {
                return ApiResponse<AuthResponseDto>.Fail("Invalid email or password.");
            }

            if (!user.IsActive)
            {
                return ApiResponse<AuthResponseDto>.Fail("Your account has been deactivated. Please contact support.");
            }

            var token = GenerateJwtToken(user);
            var refreshToken = GenerateRefreshToken();

            var rt = new RefreshToken
            {
                UserId = user.Id,
                Token = refreshToken,
                ExpiresAt = DateTime.UtcNow.AddDays(7),
                CreatedAt = DateTime.UtcNow
            };
            await _uow.Repository<RefreshToken>().AddAsync(rt, ct);
            await _uow.SaveChangesAsync(ct);

            await _auditLog.LogActionAsync(user.Id, "Login", "Auth", user.Id.ToString(), null, "User logged in", ipAddress, ct);

            return ApiResponse<AuthResponseDto>.Ok(new AuthResponseDto
            {
                UserId = user.Id,
                Name = user.Name,
                Email = user.Email,
                Role = user.Role,
                ProfileImage = user.ProfileImage,
                AccessToken = token,
                RefreshToken = refreshToken,
                ExpiresAt = DateTime.UtcNow.AddHours(24)
            }, "Logged in successfully");
        }

        public async Task<ApiResponse<AuthResponseDto>> RefreshTokenAsync(RefreshTokenDto request, string? ipAddress, CancellationToken ct = default)
        {
            var rtRepo = _uow.Repository<RefreshToken>();
            var tokenRecord = await rtRepo.Query(asNoTracking: false)
                .Include(r => r.User)
                .FirstOrDefaultAsync(r => r.Token == request.RefreshToken && !r.IsRevoked, ct);

            if (tokenRecord == null || tokenRecord.ExpiresAt < DateTime.UtcNow)
            {
                return ApiResponse<AuthResponseDto>.Fail("Invalid or expired refresh token.");
            }

            var user = tokenRecord.User;
            if (!user.IsActive)
            {
                return ApiResponse<AuthResponseDto>.Fail("User account is inactive.");
            }

            tokenRecord.IsRevoked = true;
            var newAccessToken = GenerateJwtToken(user);
            var newRefreshToken = GenerateRefreshToken();

            var newRt = new RefreshToken
            {
                UserId = user.Id,
                Token = newRefreshToken,
                ExpiresAt = DateTime.UtcNow.AddDays(7),
                CreatedAt = DateTime.UtcNow
            };
            await rtRepo.AddAsync(newRt, ct);
            await _uow.SaveChangesAsync(ct);

            return ApiResponse<AuthResponseDto>.Ok(new AuthResponseDto
            {
                UserId = user.Id,
                Name = user.Name,
                Email = user.Email,
                Role = user.Role,
                ProfileImage = user.ProfileImage,
                AccessToken = newAccessToken,
                RefreshToken = newRefreshToken,
                ExpiresAt = DateTime.UtcNow.AddHours(24)
            }, "Token refreshed successfully");
        }

        public async Task<ApiResponse<bool>> RevokeTokenAsync(string refreshToken, CancellationToken ct = default)
        {
            var rtRepo = _uow.Repository<RefreshToken>();
            var tokenRecord = await rtRepo.Query(asNoTracking: false)
                .FirstOrDefaultAsync(r => r.Token == refreshToken, ct);

            if (tokenRecord != null)
            {
                tokenRecord.IsRevoked = true;
                await _uow.SaveChangesAsync(ct);
            }
            return ApiResponse<bool>.Ok(true, "Token revoked");
        }

        public async Task<ApiResponse<bool>> ChangePasswordAsync(int userId, ChangePasswordDto request, CancellationToken ct = default)
        {
            var userRepo = _uow.Repository<User>();
            var user = await userRepo.Query(asNoTracking: false).FirstOrDefaultAsync(u => u.Id == userId, ct);
            if (user == null)
            {
                return ApiResponse<bool>.Fail("User not found.");
            }

            if (!BCrypt.Net.BCrypt.Verify(request.CurrentPassword, user.PasswordHash))
            {
                return ApiResponse<bool>.Fail("Current password is incorrect.");
            }

            user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.NewPassword);
            user.UpdatedAt = DateTime.UtcNow;
            await _uow.SaveChangesAsync(ct);

            await _auditLog.LogActionAsync(userId, "ChangePassword", "Auth", userId.ToString(), null, "Password changed", null, ct);

            return ApiResponse<bool>.Ok(true, "Password changed successfully.");
        }

        public async Task<ApiResponse<UserDto>> GetCurrentUserAsync(int userId, CancellationToken ct = default)
        {
            var user = await _uow.Repository<User>().GetByIdAsync(userId, ct);
            if (user == null)
            {
                return ApiResponse<UserDto>.Fail("User not found.");
            }

            return ApiResponse<UserDto>.Ok(new UserDto
            {
                Id = user.Id,
                Name = user.Name,
                Email = user.Email,
                Phone = user.Phone,
                Role = user.Role,
                ProfileImage = user.ProfileImage,
                IsActive = user.IsActive,
                CreatedAt = user.CreatedAt
            });
        }

        private string GenerateJwtToken(User user)
        {
            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_config["Jwt:Key"] ?? "CricketHeroesSuperSecretSecretKey2026!DefaultKeyAtLeast32CharsLong"));
            var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

            var claims = new List<Claim>
            {
                new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
                new Claim(ClaimTypes.Email, user.Email),
                new Claim(ClaimTypes.Name, user.Name),
                new Claim(ClaimTypes.Role, user.Role)
            };

            var token = new JwtSecurityToken(
                issuer: _config["Jwt:Issuer"] ?? "CricketHeroesAPI",
                audience: _config["Jwt:Audience"] ?? "CricketHeroesClients",
                claims: claims,
                expires: DateTime.UtcNow.AddHours(24),
                signingCredentials: creds
            );

            return new JwtSecurityTokenHandler().WriteToken(token);
        }

        private static string GenerateRefreshToken()
        {
            var randomNumber = new byte[64];
            using var rng = RandomNumberGenerator.Create();
            rng.GetBytes(randomNumber);
            return Convert.ToBase64String(randomNumber);
        }
    }
}
