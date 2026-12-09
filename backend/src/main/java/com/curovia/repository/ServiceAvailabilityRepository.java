package com.curovia.repository;

import com.curovia.entity.ServiceAvailability;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface ServiceAvailabilityRepository extends JpaRepository<ServiceAvailability, Long> {
    List<ServiceAvailability> findByProviderIdAndIsAvailableTrue(Long providerId);
    List<ServiceAvailability> findByProviderIdAndServiceId(Long providerId, Long serviceId);
}
