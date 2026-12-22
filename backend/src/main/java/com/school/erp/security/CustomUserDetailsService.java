package com.school.erp.security;

import com.school.erp.common.AppConstants;
import com.school.erp.user.User;
import com.school.erp.user.UserRepository;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
public class CustomUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;

    public CustomUserDetailsService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String login) throws UsernameNotFoundException {
        User user = userRepository.findActiveByLogin(AppConstants.DEFAULT_SCHOOL_ID, login)
                .orElseThrow(() -> new UsernameNotFoundException("User not found: " + login));
        return new UserPrincipal(user);
    }

    public UserPrincipal loadUserById(UUID userId) {
        User user = userRepository.findById(userId)
                .filter(u -> u.getDeletedAt() == null && u.isActive())
                .orElseThrow(() -> new UsernameNotFoundException("Active user not found"));
        return new UserPrincipal(user);
    }
}
