package com.school.erp.security;

import com.school.erp.user.Permission;
import com.school.erp.user.Role;
import com.school.erp.user.User;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.time.Instant;
import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.Set;
import java.util.UUID;

public class UserPrincipal implements UserDetails {
    private static final long serialVersionUID = 1L;

    private final UUID userId;
    private final UUID schoolId;
    private final UUID branchId;
    private final String username;
    private final String email;
    private final String fullName;
    private final String passwordHash;
    private final boolean active;
    private final Instant lockedUntil;
    private final Set<String> roleCodes;
    private final Set<GrantedAuthority> authorities;

    public UserPrincipal(User user) {
        this.userId = user.getId();
        this.schoolId = user.getSchoolId();
        this.branchId = user.getBranchId();
        this.username = user.getUsername();
        this.email = user.getEmail();
        this.fullName = user.getFullName();
        this.passwordHash = user.getPasswordHash();
        this.active = user.isActive() && user.getDeletedAt() == null;
        this.lockedUntil = user.getLockedUntil();

        Set<String> codes = new LinkedHashSet<>();
        Set<GrantedAuthority> auths = new LinkedHashSet<>();
        for (Role role : user.getRoles()) {
            codes.add(role.getCode());
            auths.add(new SimpleGrantedAuthority("ROLE_" + role.getCode()));
            for (Permission permission : role.getPermissions()) {
                auths.add(new SimpleGrantedAuthority(permission.getCode()));
            }
        }
        this.roleCodes = Set.copyOf(codes);
        this.authorities = Set.copyOf(auths);
    }

    public UUID getUserId() { return userId; }
    public UUID getSchoolId() { return schoolId; }
    public UUID getBranchId() { return branchId; }
    public String getEmail() { return email; }
    public String getFullName() { return fullName; }
    public Set<String> getRoleCodes() { return roleCodes; }

    public boolean hasRole(String code) {
        return roleCodes.contains(code);
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() { return authorities; }

    @Override
    public String getPassword() { return passwordHash; }

    @Override
    public String getUsername() { return username; }

    @Override
    public boolean isAccountNonExpired() { return true; }

    @Override
    public boolean isAccountNonLocked() {
        return lockedUntil == null || lockedUntil.isBefore(Instant.now());
    }

    @Override
    public boolean isCredentialsNonExpired() { return true; }

    @Override
    public boolean isEnabled() { return active; }
}
