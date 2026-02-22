package com.salaryapp.auth;

import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.core.userdetails.UserDetailsService;

@Configuration
@RequiredArgsConstructor
@Slf4j
public class AuthBeans {
    private final AuthService authService;

    @Bean
    public UserDetailsService userDetailsService() {
        return authService.userDetailsService();
    }

    @PostConstruct
    public void bootstrapAdmin() {
        try {
            authService.ensureDefaultAdmin();
        } catch (Exception e) {
            // Do not fail app startup if Firestore is unavailable/misconfigured.
            log.warn("Skipping default admin bootstrap: {}", e.getMessage());
        }
    }
}
