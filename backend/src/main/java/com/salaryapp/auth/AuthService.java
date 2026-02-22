package com.salaryapp.auth;

import com.google.cloud.firestore.Firestore;
import com.google.cloud.firestore.QueryDocumentSnapshot;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.Objects;

@Service
@RequiredArgsConstructor
public class AuthService {
    private static final String USERS = "users";

    private final Firestore firestore;
    private final JwtService jwtService;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.admin.username}")
    private String adminUsername;

    @Value("${app.admin.password}")
    private String adminPassword;

    public UserDetailsService userDetailsService() {
        return this::loadUserByUsername;
    }

    public UserAccount loadUserByUsername(String username) {
        if (adminUsername.equals(username)) {
            return buildLocalAdminAccount();
        }
        try {
            List<QueryDocumentSnapshot> docs = firestore.collection(USERS)
                    .whereEqualTo("username", username)
                    .limit(1)
                    .get()
                    .get()
                    .getDocuments();
            if (docs.isEmpty()) {
                throw new UsernameNotFoundException("User not found");
            }
            QueryDocumentSnapshot doc = docs.getFirst();
            return UserAccount.builder()
                    .id(doc.getId())
                    .username(doc.getString("username"))
                    .passwordHash(doc.getString("passwordHash"))
                    .role(Role.valueOf(Objects.requireNonNull(doc.getString("role"))))
                    .employeeId(doc.getString("employeeId"))
                    .build();
        } catch (Exception e) {
            throw new UsernameNotFoundException("Failed to load user", e);
        }
    }

    public AuthDtos.LoginResponse login(AuthDtos.LoginRequest request) {
        if (adminUsername.equals(request.username()) && adminPassword.equals(request.password())) {
            UserAccount admin = buildLocalAdminAccount();
            String jwt = jwtService.generateToken(admin);
            return new AuthDtos.LoginResponse(jwt, admin.getRole(), admin.getUsername(), admin.getEmployeeId());
        }

        UserAccount user = loadUserByUsername(request.username());
        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new UsernameNotFoundException("Invalid credentials");
        }
        String jwt = jwtService.generateToken(user);
        return new AuthDtos.LoginResponse(jwt, user.getRole(), user.getUsername(), user.getEmployeeId());
    }

    public void ensureDefaultAdmin() {
        try {
            List<QueryDocumentSnapshot> docs = firestore.collection(USERS)
                    .whereEqualTo("role", Role.ADMIN.name())
                    .limit(1)
                    .get()
                    .get()
                    .getDocuments();
            if (docs.isEmpty()) {
                firestore.collection(USERS).add(Map.of(
                        "username", adminUsername,
                        "passwordHash", passwordEncoder.encode(adminPassword),
                        "role", Role.ADMIN.name(),
                        "employeeId", ""
                )).get();
            }
        } catch (Exception e) {
            throw new RuntimeException("Unable to bootstrap admin", e);
        }
    }

    private UserAccount buildLocalAdminAccount() {
        return UserAccount.builder()
                .id("local-admin")
                .username(adminUsername)
                .passwordHash(passwordEncoder.encode(adminPassword))
                .role(Role.ADMIN)
                .employeeId("")
                .build();
    }
}
