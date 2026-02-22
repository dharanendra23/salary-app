package com.salaryapp.auth;

import com.google.cloud.firestore.Firestore;
import com.google.cloud.firestore.QueryDocumentSnapshot;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Objects;

@Service
@RequiredArgsConstructor
public class AuthService {
    private static final String USERS = "users";

    private final Firestore firestore;
    private final JwtService jwtService;
    private final PasswordEncoder passwordEncoder;

    public UserDetailsService userDetailsService() {
        return this::loadUserByUsername;
    }

    public UserAccount loadUserByUsername(String username) {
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
                throw new RuntimeException("No admin user found in Firestore users collection");
            }
        } catch (Exception e) {
            throw new RuntimeException("Unable to bootstrap admin", e);
        }
    }
}
