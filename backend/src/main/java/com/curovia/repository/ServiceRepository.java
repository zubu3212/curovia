package com.curovia.repository;

import com.curovia.entity.ServiceEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface ServiceRepository extends JpaRepository<ServiceEntity, Long> {
    Optional<ServiceEntity> findByServiceCode(String serviceCode);
    List<ServiceEntity> findByCategory(ServiceEntity.Category category);
    Optional<ServiceEntity> findByServiceNameContainingIgnoreCase(String name);
}
