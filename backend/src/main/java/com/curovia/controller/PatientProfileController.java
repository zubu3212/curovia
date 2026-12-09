package com.curovia.controller;

import com.curovia.dto.ApiResponse;
import com.curovia.entity.PatientProfile;
import com.curovia.entity.User;
import com.curovia.repository.PatientProfileRepository;
import com.curovia.repository.UserRepository;
import com.curovia.service.AuthService;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import javax.imageio.ImageIO;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Base64;

@RestController
@RequestMapping("/api/profile")
@CrossOrigin(origins = "*", maxAge = 3600)
public class PatientProfileController {
    private static final String JPEG_PREFIX = "data:image/jpeg;base64,";
    private static final int MAX_PHOTO_LENGTH = 140_000;

    private final PatientProfileRepository profileRepository;
    private final AuthService authService;
    private final UserRepository userRepository;

    public PatientProfileController(PatientProfileRepository profileRepository, AuthService authService,
                                    UserRepository userRepository) {
        this.profileRepository = profileRepository;
        this.authService = authService;
        this.userRepository = userRepository;
    }

    @GetMapping("/photo")
    public ResponseEntity<ApiResponse<String>> getPhoto() {
        return ResponseEntity.ok(ApiResponse.ok("Profile photo", authService.getCurrentAuthenticatedUser().getProfilePhoto()));
    }

    @PutMapping("/photo")
    public ResponseEntity<ApiResponse<String>> updatePhoto(@RequestBody PhotoRequest request) {
        String photo = request.photo();
        if (photo != null && !isValidPhoto(photo)) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Invalid profile photo"));
        }
        User user = authService.getCurrentAuthenticatedUser();
        user.setProfilePhoto(photo);
        userRepository.save(user);
        return ResponseEntity.ok(ApiResponse.ok("Profile photo updated", photo));
    }

    public record PhotoRequest(String photo) {}

    private boolean isValidPhoto(String photo) {
        if (!photo.startsWith(JPEG_PREFIX) || photo.length() > MAX_PHOTO_LENGTH) {
            return false;
        }
        try {
            byte[] bytes = Base64.getDecoder().decode(photo.substring(JPEG_PREFIX.length()));
            var readers = ImageIO.getImageReadersByFormatName("jpeg");
            var reader = readers.next();
            try (var image = ImageIO.createImageInputStream(new ByteArrayInputStream(bytes))) {
                reader.setInput(image, true, true);
                int width = reader.getWidth(0);
                int height = reader.getHeight(0);
                return width > 0 && height > 0 && width <= 512 && height <= 512 && reader.read(0) != null;
            } finally {
                reader.dispose();
            }
        } catch (IllegalArgumentException | IOException invalid) {
            return false;
        }
    }

    @GetMapping
    public ResponseEntity<ApiResponse<PatientProfile>> getProfile() {
        User user = authService.getCurrentAuthenticatedUser();
        PatientProfile profile = profileRepository.findByUserId(user.getId())
                .orElseGet(() -> {
                    PatientProfile p = new PatientProfile(user);
                    return profileRepository.save(p);
                });
        return ResponseEntity.ok(ApiResponse.ok("Profile retrieved", profile));
    }

    @PutMapping
    @Transactional
    public ResponseEntity<ApiResponse<PatientProfile>> updateProfile(@RequestBody ProfileUpdate updated) {
        User user = authService.getCurrentAuthenticatedUser();
        if (updated.fullName != null) {
            String name = updated.fullName.strip();
            if (name.isEmpty() || name.length() > 100) {
                return ResponseEntity.badRequest().body(ApiResponse.error("Enter a valid full name"));
            }
            if (!name.equals(user.getFullName())) {
                user.setFullName(name);
                userRepository.save(user);
            }
        }
        PatientProfile profile = profileRepository.findByUserId(user.getId())
                .orElseGet(() -> new PatientProfile(user));

        profile.setDateOfBirth(updated.getDateOfBirth());
        profile.setGender(updated.getGender());
        profile.setBloodGroup(updated.getBloodGroup());
        profile.setAddress(updated.getAddress());
        profile.setCity(updated.getCity() != null ? updated.getCity() : "Dhaka");
        profile.setPreferredArea(updated.getPreferredArea() != null ? updated.getPreferredArea() : "Dhanmondi");
        profile.setEmergencyContactName(updated.getEmergencyContactName());
        profile.setEmergencyContactPhone(updated.getEmergencyContactPhone());

        PatientProfile saved = profileRepository.save(profile);
        return ResponseEntity.ok(ApiResponse.ok("Profile updated successfully", saved));
    }

    public static class ProfileUpdate extends PatientProfile {
        public String fullName;
    }
}
