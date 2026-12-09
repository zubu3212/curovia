package com.curovia.service;

import com.curovia.config.JwtTokenProvider;
import com.curovia.dto.AuthRequest;
import com.curovia.dto.AuthResponse;
import com.curovia.dto.RegisterRequest;
import com.curovia.entity.PatientProfile;
import com.curovia.entity.User;
import com.curovia.repository.PatientProfileRepository;
import com.curovia.repository.UserRepository;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.UUID;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PatientProfileRepository patientProfileRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtTokenProvider tokenProvider;

    public AuthService(UserRepository userRepository,
                       PatientProfileRepository patientProfileRepository,
                       PasswordEncoder passwordEncoder,
                       AuthenticationManager authenticationManager,
                       JwtTokenProvider tokenProvider) {
        this.userRepository = userRepository;
        this.patientProfileRepository = patientProfileRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.tokenProvider = tokenProvider;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        if (userRepository.existsByUsername(request.getUsername())) {
            throw new IllegalArgumentException("Username is already taken!");
        }

        String email = request.getEmail();
        if (email != null && email.isBlank()) email = null;
        if (email != null && userRepository.existsByEmail(email)) {
            throw new IllegalArgumentException("Email is already registered!");
        }

        User user = new User();
        user.setUsername(request.getUsername());
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setFullName(request.getFullName());
        user.setPhone(request.getPhone());
        user.setRole(request.getRole() == User.Role.FAMILY_MEMBER ? User.Role.FAMILY_MEMBER : User.Role.PATIENT);
        user.setIsActive(true);

        User savedUser = userRepository.save(user);

        // If patient, create default profile
        if (savedUser.getRole() == User.Role.PATIENT) {
            PatientProfile profile = new PatientProfile(savedUser);
            profile.setCity("Dhaka");
            profile.setPreferredArea("Dhanmondi");
            patientProfileRepository.save(profile);
        }

        String token = tokenProvider.generateToken(savedUser);
        return new AuthResponse(token, savedUser);
    }

    @Transactional
    public AuthResponse loginWithGoogle(String subject, String email, String name) {
        User user = userRepository.findByGoogleSubject(subject).orElseGet(() -> {
            if (userRepository.existsByEmail(email)) {
                throw new IllegalArgumentException("Google email already registered");
            }
            User patient = new User("google_" + UUID.randomUUID(), email,
                    passwordEncoder.encode(UUID.randomUUID().toString()), name, null, User.Role.PATIENT);
            patient.setGoogleSubject(subject);
            User saved = userRepository.save(patient);
            PatientProfile profile = new PatientProfile(saved);
            profile.setCity("Dhaka");
            profile.setPreferredArea("Dhanmondi");
            patientProfileRepository.save(profile);
            return saved;
        });
        if (!Boolean.TRUE.equals(user.getIsActive())) throw new IllegalArgumentException("Account unavailable");
        return new AuthResponse(tokenProvider.generateToken(user), user);
    }

    public AuthResponse login(AuthRequest request) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getUsername(), request.getPassword())
        );

        SecurityContextHolder.getContext().setAuthentication(authentication);
        User user = userRepository.findByUsername(request.getUsername())
                .or(() -> userRepository.findByEmail(request.getUsername()))
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        String token = tokenProvider.generateToken(user);
        return new AuthResponse(token, user);
    }

    public User getCurrentAuthenticatedUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getPrincipal())) {
            throw new IllegalStateException("No authenticated user found in context");
        }
        String username = auth.getName();
        return userRepository.findByUsername(username)
                .or(() -> userRepository.findByEmail(username))
                .orElseThrow(() -> new IllegalStateException("Authenticated user not found in database: " + username));
    }
}
