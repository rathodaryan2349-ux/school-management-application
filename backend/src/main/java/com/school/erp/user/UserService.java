package com.school.erp.user;

import com.school.erp.common.PagedResponse;
import com.school.erp.exception.BusinessRuleException;
import com.school.erp.exception.ResourceNotFoundException;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PermissionRepository permissionRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserRepository userRepository,
                       RoleRepository roleRepository,
                       PermissionRepository permissionRepository,
                       PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.permissionRepository = permissionRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public PagedResponse<UserSummaryDto> listUsers(UUID schoolId, String search, int page, int size) {
        var result = userRepository.searchUsers(schoolId, search, PageRequest.of(page, Math.min(size, 100)));
        return PagedResponse.from(result.map(UserSummaryDto::from));
    }

    @Transactional(readOnly = true)
    public UserSummaryDto getUser(UUID schoolId, UUID userId) {
        User user = findOwnedUser(schoolId, userId);
        return UserSummaryDto.from(user);
    }

    @Transactional
    public UserSummaryDto createUser(UUID schoolId, CreateUserDto dto) {
        userRepository.findBySchoolIdAndUsernameIgnoreCaseAndDeletedAtIsNull(schoolId, dto.username().trim())
                .ifPresent(u -> { throw new BusinessRuleException("Username is already taken"); });
        userRepository.findBySchoolIdAndEmailIgnoreCaseAndDeletedAtIsNull(schoolId, dto.email().trim())
                .ifPresent(u -> { throw new BusinessRuleException("Email is already registered"); });

        User user = new User();
        user.setSchoolId(schoolId);
        user.setBranchId(dto.branchId());
        user.setUsername(dto.username().trim());
        user.setEmail(dto.email().trim().toLowerCase());
        user.setPhone(dto.phone());
        user.setFirstName(dto.firstName().trim());
        user.setLastName(dto.lastName() == null ? null : dto.lastName().trim());
        user.setPasswordHash(passwordEncoder.encode(dto.password()));
        user.setActive(true);
        user.setRoles(resolveRoles(schoolId, dto.roleCodes()));
        return UserSummaryDto.from(userRepository.save(user));
    }

    @Transactional
    public UserSummaryDto updateUserRolesAndStatus(UUID schoolId, UUID userId, UpdateUserDto dto) {
        User user = findOwnedUser(schoolId, userId);
        if (dto.firstName() != null && !dto.firstName().isBlank()) {
            user.setFirstName(dto.firstName().trim());
        }
        if (dto.lastName() != null) {
            user.setLastName(dto.lastName().trim());
        }
        if (dto.phone() != null) {
            user.setPhone(dto.phone().trim());
        }
        if (dto.active() != null) {
            user.setActive(dto.active());
        }
        if (dto.roleCodes() != null && !dto.roleCodes().isEmpty()) {
            user.setRoles(resolveRoles(schoolId, dto.roleCodes()));
        }
        return UserSummaryDto.from(userRepository.save(user));
    }

    @Transactional
    public void softDeleteUser(UUID schoolId, UUID userId) {
        User user = findOwnedUser(schoolId, userId);
        user.setActive(false);
        user.setDeletedAt(Instant.now());
        userRepository.save(user);
    }

    @Transactional(readOnly = true)
    public List<RoleDto> listRoles(UUID schoolId) {
        return roleRepository.findBySchoolIdOrderByNameAsc(schoolId).stream()
                .map(RoleDto::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<Permission> listPermissions() {
        return permissionRepository.findAllByOrderByModuleAscCodeAsc();
    }

    @Transactional
    public RoleDto createCustomRole(UUID schoolId, CreateRoleDto dto) {
        roleRepository.findBySchoolIdAndCode(schoolId, dto.code().trim().toUpperCase())
                .ifPresent(r -> { throw new BusinessRuleException("Role code already exists"); });
        Role role = new Role();
        role.setSchoolId(schoolId);
        role.setCode(dto.code().trim().toUpperCase());
        role.setName(dto.name().trim());
        role.setDescription(dto.description());
        role.setSystemRole(false);
        if (dto.permissionIds() != null && !dto.permissionIds().isEmpty()) {
            role.setPermissions(new HashSet<>(permissionRepository.findAllById(dto.permissionIds())));
        }
        return RoleDto.from(roleRepository.save(role));
    }

    @Transactional
    public RoleDto updateRolePermissions(UUID schoolId, UUID roleId, Set<UUID> permissionIds) {
        Role role = roleRepository.findById(roleId)
                .filter(r -> r.getSchoolId().equals(schoolId))
                .orElseThrow(() -> new ResourceNotFoundException("Role not found"));
        role.setPermissions(new HashSet<>(permissionRepository.findAllById(permissionIds)));
        return RoleDto.from(roleRepository.save(role));
    }

    private Set<Role> resolveRoles(UUID schoolId, Set<String> roleCodes) {
        Set<Role> resolved = new HashSet<>();
        for (String code : roleCodes) {
            Role role = roleRepository.findBySchoolIdAndCode(schoolId, code.trim().toUpperCase())
                    .orElseThrow(() -> new ResourceNotFoundException("Role not found: " + code));
            resolved.add(role);
        }
        return resolved;
    }

    private User findOwnedUser(UUID schoolId, UUID userId) {
        return userRepository.findById(userId)
                .filter(u -> u.getSchoolId().equals(schoolId) && u.getDeletedAt() == null)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }

    public record CreateUserDto(
            UUID branchId,
            @NotBlank String username,
            @NotBlank @Email String email,
            String phone,
            @NotBlank String firstName,
            String lastName,
            @NotBlank String password,
            @NotEmpty Set<String> roleCodes
    ) {}

    public record UpdateUserDto(
            String firstName,
            String lastName,
            String phone,
            Boolean active,
            Set<String> roleCodes
    ) {}

    public record CreateRoleDto(
            @NotBlank String code,
            @NotBlank String name,
            String description,
            Set<UUID> permissionIds
    ) {}

    public record UserSummaryDto(
            UUID id,
            UUID schoolId,
            UUID branchId,
            String username,
            String email,
            String phone,
            String firstName,
            String lastName,
            String fullName,
            boolean active,
            boolean twoFactorEnabled,
            Instant lastLoginAt,
            List<String> roles
    ) {
        public static UserSummaryDto from(User u) {
            return new UserSummaryDto(
                    u.getId(), u.getSchoolId(), u.getBranchId(), u.getUsername(), u.getEmail(),
                    u.getPhone(), u.getFirstName(), u.getLastName(), u.getFullName(), u.isActive(),
                    u.isTwoFactorEnabled(), u.getLastLoginAt(),
                    u.getRoles().stream().map(Role::getCode).sorted().toList()
            );
        }
    }

    public record RoleDto(
            UUID id,
            String code,
            String name,
            String description,
            boolean systemRole,
            List<String> permissions
    ) {
        public static RoleDto from(Role r) {
            return new RoleDto(
                    r.getId(), r.getCode(), r.getName(), r.getDescription(), r.isSystemRole(),
                    r.getPermissions().stream().map(Permission::getCode).sorted().toList()
            );
        }
    }
}
