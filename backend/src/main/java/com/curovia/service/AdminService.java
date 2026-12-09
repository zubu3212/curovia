package com.curovia.service;

import com.curovia.entity.User;
import com.curovia.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class AdminService {

    private final UserRepository userRepository;
    private final ProviderRepository providerRepository;
    private final ServiceRepository serviceRepository;
    private final CarePlanRepository carePlanRepository;
    private final CareTaskRepository careTaskRepository;
    private final PrescriptionDocumentRepository prescriptionRepository;

    public AdminService(UserRepository userRepository,
                        ProviderRepository providerRepository,
                        ServiceRepository serviceRepository,
                        CarePlanRepository carePlanRepository,
                        CareTaskRepository careTaskRepository,
                        PrescriptionDocumentRepository prescriptionRepository) {
        this.userRepository = userRepository;
        this.providerRepository = providerRepository;
        this.serviceRepository = serviceRepository;
        this.carePlanRepository = carePlanRepository;
        this.careTaskRepository = careTaskRepository;
        this.prescriptionRepository = prescriptionRepository;
    }

    public Map<String, Object> getSystemMetrics() {
        Map<String, Object> metrics = new HashMap<>();
        metrics.put("totalUsers", userRepository.count());
        metrics.put("verifiedProviders", providerRepository.count());
        metrics.put("diagnosticServicesCatalog", serviceRepository.count());
        metrics.put("totalCarePlans", carePlanRepository.count());
        metrics.put("totalPrescriptions", prescriptionRepository.count());
        metrics.put("totalTasks", careTaskRepository.count());
        metrics.put("systemHealth", "OPERATIONAL");
        metrics.put("safetyRuleStatus", "ENFORCED: Zero medical prescription or diagnosis generation permitted.");
        return metrics;
    }

    public List<User> getAllUsers() {
        return userRepository.findAll();
    }

    @Transactional
    public User toggleUserStatus(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + userId));
        user.setIsActive(!user.getIsActive());
        return userRepository.save(user);
    }
}
