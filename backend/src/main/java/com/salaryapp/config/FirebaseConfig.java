package com.salaryapp.config;

import com.google.auth.oauth2.GoogleCredentials;
import com.google.cloud.firestore.Firestore;
import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;
import com.google.firebase.cloud.FirestoreClient;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.io.FileInputStream;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Optional;

@Configuration
public class FirebaseConfig {

    @Value("${app.firebase.credentials-path:./service-account.json}")
    private String credentialsPath;

    @Bean
    public Firestore firestore() throws IOException {
        if (FirebaseApp.getApps().isEmpty()) {
            GoogleCredentials credentials = loadCredentials();
            FirebaseOptions options = FirebaseOptions.builder()
                    .setCredentials(credentials)
                    .build();
            FirebaseApp.initializeApp(options);
        }
        return FirestoreClient.getFirestore();
    }

    private GoogleCredentials loadCredentials() throws IOException {
        Optional<Path> configuredPath = resolveExistingPath(credentialsPath);
        if (configuredPath.isPresent()) {
            try (FileInputStream serviceAccount = new FileInputStream(configuredPath.get().toFile())) {
                return GoogleCredentials.fromStream(serviceAccount);
            }
        }

        String envPath = System.getenv("GOOGLE_APPLICATION_CREDENTIALS");
        Optional<Path> envCredentialsPath = resolveExistingPath(envPath);
        if (envCredentialsPath.isPresent()) {
            try (FileInputStream serviceAccount = new FileInputStream(envCredentialsPath.get().toFile())) {
                return GoogleCredentials.fromStream(serviceAccount);
            }
        }

        try {
            return GoogleCredentials.getApplicationDefault();
        } catch (IOException ignored) {
            String message = "Firebase credentials not found. Set app.firebase.credentials-path, " +
                    "FIREBASE_CREDENTIALS_PATH, or GOOGLE_APPLICATION_CREDENTIALS to a valid service account JSON file.";
            throw new IOException(message);
        }
    }

    private Optional<Path> resolveExistingPath(String rawPath) {
        if (rawPath == null || rawPath.isBlank()) {
            return Optional.empty();
        }
        Path path = Path.of(rawPath).toAbsolutePath().normalize();
        return Files.exists(path) ? Optional.of(path) : Optional.empty();
    }
}
