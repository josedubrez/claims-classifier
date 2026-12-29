package com.claims.orchestrator.security;

import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Loads users and their roles from the users / user_roles tables. */
@Service
public class DatabaseUserDetailsService implements UserDetailsService {

    private final UserRepository users;

    public DatabaseUserDetailsService(UserRepository users) {
        this.users = users;
    }

    @Override
    @Transactional(readOnly = true)
    public UserDetails loadUserByUsername(String username) {
        UserEntity u = users.findById(username).orElseThrow(() -> new UsernameNotFoundException(username));
        return new User(u.getUsername(), u.getPasswordHash(), u.isEnabled(), true, true, true,
                u.getRoles().stream().map(r -> new SimpleGrantedAuthority("ROLE_" + r)).toList());
    }

    /** Display name for a user, falling back to the username. */
    @Transactional(readOnly = true)
    public String displayName(String username) {
        return users.findById(username).map(UserEntity::getDisplayName).orElse(username);
    }
}
