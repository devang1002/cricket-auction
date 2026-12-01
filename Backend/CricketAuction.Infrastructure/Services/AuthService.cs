using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using AutoMapper;
using Microsoft.EntityFrameworkCore;
using CricketAuction.Application.Common;
using CricketAuction.Application.DTOs.Auth;
using CricketAuction.Application.Interfaces.Repositories;
using CricketAuction.Application.Interfaces.Services;
using CricketAuction.Domain.Entities;
using CricketAuction.Domain.Enums;

namespace CricketAuction.Infrastructure.Services
{
    public class AuthService : IAuthService
    {
        private readonly IUnitOfWork _unitOfWork;
        private readonly IJwtService _jwtService;
        private readonly ICurrentUserService _currentUserService;
        private readonly IMapper _mapper;
        private readonly IAuditService _auditService;

        public AuthService(
            IUnitOfWork unitOfWork,
            IJwtService jwtService,
            ICurrentUserService currentUserService,
            IMapper mapper,
            IAuditService auditService)
        {
            _unitOfWork = unitOfWork;
            _jwtService = jwtService;
            _currentUserService = currentUserService;
            _mapper = mapper;
            _auditService = auditService;
        }

        public async Task<ApiResponse<LoginResponseDto>> LoginAsync(LoginRequestDto request)
        {
            var user = (await _unitOfWork.Users.GetAsync(
                u => (u.Username == request.UsernameOrEmail || u.Email == request.UsernameOrEmail) && !u.IsDeleted,
                includes: new List<System.Linq.Expressions.Expression<Func<User, object>>>
                {
                    u => u.Role!,
                    u => u.Team!
                }
            )).FirstOrDefault();

            if (user == null || !BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
            {
                return ApiResponse<LoginResponseDto>.Fail("Invalid username/email or password.");
            }

            if (!user.IsActive)
            {
                return ApiResponse<LoginResponseDto>.Fail("Your account is currently disabled. Please contact the administrator.");
            }

            // Ensure devangprajapati055 is SuperAdmin with full access to Seasons, Tournaments & Auctions
            if (user.Username.Equals("devangprajapati055", StringComparison.OrdinalIgnoreCase) && user.RoleType != UserRoleType.SuperAdmin)
            {
                user.RoleType = UserRoleType.SuperAdmin;
                await _unitOfWork.Users.UpdateAsync(user);
                await _unitOfWork.SaveChangesAsync();
            }

            var userDto = _mapper.Map<UserDto>(user);

            // Fetch permissions
            if (user.RoleId.HasValue)
            {
                var rolePerms = await _unitOfWork.RolePermissions.GetAsync(
                    rp => rp.RoleId == user.RoleId.Value,
                    includes: new List<System.Linq.Expressions.Expression<Func<RolePermission, object>>> { rp => rp.Permission }
                );
                userDto.Permissions = rolePerms.Select(rp => rp.Permission.Code).ToList();
            }

            var token = _jwtService.GenerateToken(userDto, out var expiration);
            var refreshToken = _jwtService.GenerateRefreshToken();

            user.RefreshToken = refreshToken;
            user.RefreshTokenExpiryTime = DateTime.UtcNow.AddDays(7);
            await _unitOfWork.Users.UpdateAsync(user);
            await _unitOfWork.SaveChangesAsync();

            await _auditService.LogActionAsync("USER_LOGIN", "Authentication", "User", user.Id.ToString(), null, $"User {user.Username} logged in successfully");

            return ApiResponse<LoginResponseDto>.Ok(new LoginResponseDto
            {
                Token = token,
                RefreshToken = refreshToken,
                Expiration = expiration,
                User = userDto
            }, "Login successful");
        }

        public async Task<ApiResponse<LoginResponseDto>> RefreshTokenAsync(RefreshTokenDto request)
        {
            var userId = _jwtService.ValidateTokenAndGetUserId(request.Token);
            if (!userId.HasValue)
            {
                return ApiResponse<LoginResponseDto>.Fail("Invalid access token.");
            }

            var user = await _unitOfWork.Users.GetByIdAsync(userId.Value);
            if (user == null || user.RefreshToken != request.RefreshToken || user.RefreshTokenExpiryTime <= DateTime.UtcNow)
            {
                return ApiResponse<LoginResponseDto>.Fail("Invalid or expired refresh token.");
            }

            var userDto = _mapper.Map<UserDto>(user);
            if (user.RoleId.HasValue)
            {
                var rolePerms = await _unitOfWork.RolePermissions.GetAsync(
                    rp => rp.RoleId == user.RoleId.Value,
                    includes: new List<System.Linq.Expressions.Expression<Func<RolePermission, object>>> { rp => rp.Permission }
                );
                userDto.Permissions = rolePerms.Select(rp => rp.Permission.Code).ToList();
            }

            var newToken = _jwtService.GenerateToken(userDto, out var expiration);
            var newRefreshToken = _jwtService.GenerateRefreshToken();

            user.RefreshToken = newRefreshToken;
            user.RefreshTokenExpiryTime = DateTime.UtcNow.AddDays(7);
            await _unitOfWork.Users.UpdateAsync(user);
            await _unitOfWork.SaveChangesAsync();

            return ApiResponse<LoginResponseDto>.Ok(new LoginResponseDto
            {
                Token = newToken,
                RefreshToken = newRefreshToken,
                Expiration = expiration,
                User = userDto
            }, "Token refreshed successfully");
        }

        public async Task<ApiResponse<UserDto>> RegisterUserAsync(RegisterUserDto request)
        {
            if (string.IsNullOrWhiteSpace(request.Username))
            {
                request.Username = !string.IsNullOrWhiteSpace(request.Email)
                    ? request.Email.Split('@')[0].ToLower()
                    : (request.FullName ?? "user").Replace(" ", "").ToLower();
            }

            var baseUsername = request.Username.Trim().ToLower();
            var username = baseUsername;
            int suffix = 1;
            while (await _unitOfWork.Users.AnyAsync(u => u.Username == username))
            {
                username = $"{baseUsername}{suffix++}";
            }
            request.Username = username;

            var emailExists = await _unitOfWork.Users.AnyAsync(u => u.Email == request.Email.Trim());
            if (emailExists)
            {
                return ApiResponse<UserDto>.Fail("An account with this email address already exists.");
            }

            var user = _mapper.Map<User>(request);
            user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password);

            if (request.RoleId.HasValue)
            {
                user.RoleId = request.RoleId.Value;
            }
            else
            {
                var role = (await _unitOfWork.Roles.GetAsync(r => r.Name == request.RoleType.ToString())).FirstOrDefault();
                if (role != null)
                {
                    user.RoleId = role.Id;
                }
            }

            await _unitOfWork.Users.AddAsync(user);
            await _unitOfWork.SaveChangesAsync();

            await _auditService.LogActionAsync("USER_CREATED", "Authentication", "User", user.Id.ToString(), null, $"User {user.Username} registered with role {user.RoleType}");

            var userDto = _mapper.Map<UserDto>(user);
            return ApiResponse<UserDto>.Ok(userDto, "User registered successfully");
        }

        public async Task<ApiResponse<UserDto>> GetCurrentUserAsync()
        {
            if (!_currentUserService.UserId.HasValue)
            {
                return ApiResponse<UserDto>.Fail("User is not authenticated.");
            }

            var user = (await _unitOfWork.Users.GetAsync(
                u => u.Id == _currentUserService.UserId.Value,
                includes: new List<System.Linq.Expressions.Expression<Func<User, object>>>
                {
                    u => u.Role!,
                    u => u.Team!
                }
            )).FirstOrDefault();

            if (user == null)
            {
                return ApiResponse<UserDto>.Fail("User not found.");
            }

            var userDto = _mapper.Map<UserDto>(user);
            if (user.RoleId.HasValue)
            {
                var rolePerms = await _unitOfWork.RolePermissions.GetAsync(
                    rp => rp.RoleId == user.RoleId.Value,
                    includes: new List<System.Linq.Expressions.Expression<Func<RolePermission, object>>> { rp => rp.Permission }
                );
                userDto.Permissions = rolePerms.Select(rp => rp.Permission.Code).ToList();
            }

            return ApiResponse<UserDto>.Ok(userDto);
        }

        public async Task<ApiResponse> ChangePasswordAsync(ChangePasswordDto request)
        {
            if (!_currentUserService.UserId.HasValue)
            {
                return ApiResponse.Fail("User is not authenticated.");
            }

            var user = await _unitOfWork.Users.GetByIdAsync(_currentUserService.UserId.Value);
            if (user == null)
            {
                return ApiResponse.Fail("User not found.");
            }

            if (!BCrypt.Net.BCrypt.Verify(request.CurrentPassword, user.PasswordHash))
            {
                return ApiResponse.Fail("Incorrect current password.");
            }

            user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.NewPassword);
            await _unitOfWork.Users.UpdateAsync(user);
            await _unitOfWork.SaveChangesAsync();

            await _auditService.LogActionAsync("PASSWORD_CHANGED", "Authentication", "User", user.Id.ToString(), null, "Password updated successfully");

            return ApiResponse.Ok("Password changed successfully.");
        }

        public async Task<ApiResponse<PagedResponse<UserDto>>> GetUsersAsync(PaginationParams pagination, UserRoleType? roleFilter = null)
        {
            var pagedResult = await _unitOfWork.Users.GetPagedAsync(
                pagination,
                predicate: u => !u.IsDeleted &&
                                (!roleFilter.HasValue || u.RoleType == roleFilter.Value) &&
                                (string.IsNullOrEmpty(pagination.SearchTerm) ||
                                 u.Username.Contains(pagination.SearchTerm) ||
                                 u.FullName.Contains(pagination.SearchTerm) ||
                                 u.Email.Contains(pagination.SearchTerm)),
                orderBy: q => q.OrderByDescending(u => u.CreatedAt),
                includes: new List<System.Linq.Expressions.Expression<Func<User, object>>>
                {
                    u => u.Role!,
                    u => u.Team!
                }
            );

            var dtos = _mapper.Map<List<UserDto>>(pagedResult.Items);
            var response = new PagedResponse<UserDto>(dtos, pagedResult.TotalRecords, pagination.PageNumber, pagination.PageSize);
            return ApiResponse<PagedResponse<UserDto>>.Ok(response);
        }

        public async Task<ApiResponse<UserDto>> UpdateProfileAsync(UpdateProfileDto request)
        {
            if (!_currentUserService.UserId.HasValue)
            {
                return ApiResponse<UserDto>.Fail("User is not authenticated.");
            }

            if (string.IsNullOrWhiteSpace(request.FullName))
            {
                return ApiResponse<UserDto>.Fail("Full name cannot be empty.");
            }

            var user = await _unitOfWork.Users.GetByIdAsync(_currentUserService.UserId.Value);
            if (user == null)
            {
                return ApiResponse<UserDto>.Fail("User not found.");
            }

            user.FullName = request.FullName.Trim();
            if (request.PhoneNumber != null)
            {
                user.PhoneNumber = request.PhoneNumber.Trim();
            }
            if (request.AvatarUrl != null)
            {
                user.AvatarUrl = request.AvatarUrl.Trim();
            }

            await _unitOfWork.Users.UpdateAsync(user);
            await _unitOfWork.SaveChangesAsync();

            await _auditService.LogActionAsync("PROFILE_UPDATED", "Authentication", "User", user.Id.ToString(), null, $"User {user.Username} updated profile name to {user.FullName}");

            return await GetCurrentUserAsync();
        }

        public async Task<ApiResponse<UserDto>> UpdateUserAsync(int id, UpdateUserDto request)
        {
            var user = await _unitOfWork.Users.GetByIdAsync(id);
            if (user == null)
            {
                return ApiResponse<UserDto>.Fail("User not found.");
            }

            user.FullName = request.FullName;
            user.PhoneNumber = request.PhoneNumber;
            user.AvatarUrl = request.AvatarUrl;
            user.IsActive = request.IsActive;
            user.RoleType = request.RoleType;
            user.RoleId = request.RoleId;
            user.TeamId = request.TeamId;

            await _unitOfWork.Users.UpdateAsync(user);
            await _unitOfWork.SaveChangesAsync();

            await _auditService.LogActionAsync("USER_UPDATED", "Authentication", "User", user.Id.ToString(), null, $"User {user.Username} updated");

            var userDto = _mapper.Map<UserDto>(user);
            return ApiResponse<UserDto>.Ok(userDto, "User updated successfully");
        }

        public async Task<ApiResponse> DeleteUserAsync(int id)
        {
            var user = await _unitOfWork.Users.GetByIdAsync(id);
            if (user == null)
            {
                return ApiResponse.Fail("User not found.");
            }

            user.IsDeleted = true;
            await _unitOfWork.Users.UpdateAsync(user);
            await _unitOfWork.SaveChangesAsync();

            await _auditService.LogActionAsync("USER_DELETED", "Authentication", "User", user.Id.ToString(), null, $"User {user.Username} deleted");

            return ApiResponse.Ok("User deleted successfully.");
        }

        public async Task<ApiResponse<List<RoleDto>>> GetRolesAsync()
        {
            var roles = await _unitOfWork.Roles.GetAsync(orderBy: q => q.OrderBy(r => r.Id));
            var allRolePerms = await _unitOfWork.RolePermissions.GetAsync(
                includes: new List<System.Linq.Expressions.Expression<Func<RolePermission, object>>>
                {
                    rp => rp.Permission
                }
            );

            var rolePermsLookup = allRolePerms
                .Where(rp => rp.Permission != null)
                .GroupBy(rp => rp.RoleId)
                .ToDictionary(g => g.Key, g => g.Select(rp => _mapper.Map<PermissionDto>(rp.Permission)).ToList());

            var dtos = roles.Select(r => new RoleDto
            {
                Id = r.Id,
                Name = r.Name,
                Description = r.Description,
                IsSystemRole = r.IsSystemRole,
                Permissions = rolePermsLookup.ContainsKey(r.Id) ? rolePermsLookup[r.Id] : new List<PermissionDto>()
            }).ToList();

            return ApiResponse<List<RoleDto>>.Ok(dtos);
        }

        public async Task<ApiResponse<List<PermissionDto>>> GetPermissionsAsync()
        {
            var permissions = await _unitOfWork.Permissions.GetAllAsync();
            var dtos = _mapper.Map<List<PermissionDto>>(permissions);
            return ApiResponse<List<PermissionDto>>.Ok(dtos);
        }

        public async Task<ApiResponse<List<PermissionDto>>> GetRolePermissionsAsync(int roleId)
        {
            var rolePerms = await _unitOfWork.RolePermissions.GetAsync(
                predicate: rp => rp.RoleId == roleId,
                includes: new List<System.Linq.Expressions.Expression<Func<RolePermission, object>>>
                {
                    rp => rp.Permission
                }
            );

            var perms = rolePerms
                .Where(rp => rp.Permission != null)
                .Select(rp => _mapper.Map<PermissionDto>(rp.Permission))
                .ToList();

            return ApiResponse<List<PermissionDto>>.Ok(perms);
        }

        public async Task<ApiResponse<PermissionDto>> CreatePermissionAsync(CreatePermissionDto request)
        {
            if (string.IsNullOrWhiteSpace(request.Name) || string.IsNullOrWhiteSpace(request.Code) || string.IsNullOrWhiteSpace(request.Module))
            {
                return ApiResponse<PermissionDto>.Fail("Permission Name, Code, and Module are required.");
            }

            var cleanCode = request.Code.Trim().ToLowerInvariant();
            var existing = await _unitOfWork.Permissions.GetAsync(p => p.Code.ToLower() == cleanCode);
            if (existing.Any())
            {
                return ApiResponse<PermissionDto>.Fail($"A permission with code '{cleanCode}' already exists.");
            }

            var perm = new Permission
            {
                Name = request.Name.Trim(),
                Code = cleanCode,
                Module = request.Module.Trim(),
                Description = request.Description?.Trim()
            };

            await _unitOfWork.Permissions.AddAsync(perm);
            await _unitOfWork.SaveChangesAsync();

            // Always assign new permission to SuperAdmin so SuperAdmin has full system access
            var superAdminRole = (await _unitOfWork.Roles.GetAsync(r => r.Name == "SuperAdmin")).FirstOrDefault();
            if (superAdminRole != null)
            {
                await _unitOfWork.RolePermissions.AddAsync(new RolePermission { RoleId = superAdminRole.Id, PermissionId = perm.Id });
            }

            // If an additional role was specified to receive this permission immediately
            if (request.AssignToRoleId.HasValue && request.AssignToRoleId.Value > 0 && (superAdminRole == null || request.AssignToRoleId.Value != superAdminRole.Id))
            {
                await _unitOfWork.RolePermissions.AddAsync(new RolePermission { RoleId = request.AssignToRoleId.Value, PermissionId = perm.Id });
            }

            await _unitOfWork.SaveChangesAsync();
            await _auditService.LogActionAsync("PERMISSION_CREATED", "Authentication", "Permission", perm.Id.ToString(), null, $"Created permission '{perm.Name}' ({perm.Code}) under '{perm.Module}' module.");

            var dto = _mapper.Map<PermissionDto>(perm);
            return ApiResponse<PermissionDto>.Ok(dto, "Permission created successfully.");
        }

        public async Task<ApiResponse> UpdateRolePermissionsAsync(UpdateRolePermissionsDto request)
        {
            var role = await _unitOfWork.Roles.GetByIdAsync(request.RoleId);
            if (role == null)
            {
                return ApiResponse.Fail("Role not found.");
            }

            var existingPerms = await _unitOfWork.RolePermissions.GetAsync(rp => rp.RoleId == request.RoleId);
            await _unitOfWork.RolePermissions.DeleteRangeAsync(existingPerms);

            var newPerms = request.PermissionIds.Select(pid => new RolePermission
            {
                RoleId = request.RoleId,
                PermissionId = pid
            });

            await _unitOfWork.RolePermissions.AddRangeAsync(newPerms);
            await _unitOfWork.SaveChangesAsync();

            await _auditService.LogActionAsync("ROLE_PERMISSIONS_UPDATED", "Authentication", "Role", role.Id.ToString(), null, $"Updated permissions for role {role.Name}");

            return ApiResponse.Ok("Role permissions updated successfully.");
        }
    }
}
