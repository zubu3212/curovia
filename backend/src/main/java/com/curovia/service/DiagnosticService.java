package com.curovia.service;

import com.curovia.entity.ServiceEntity;
import com.curovia.repository.ServiceRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
public class DiagnosticService {

    private final ServiceRepository serviceRepository;

    public DiagnosticService(ServiceRepository serviceRepository) {
        this.serviceRepository = serviceRepository;
    }

    public List<ServiceEntity> getAllServices() {
        return serviceRepository.findAll();
    }

    public List<ServiceEntity> getServicesByCategory(ServiceEntity.Category category) {
        return serviceRepository.findByCategory(category);
    }

    public Optional<ServiceEntity> getServiceById(Long id) {
        return serviceRepository.findById(id);
    }

    @Transactional
    public ServiceEntity createOrUpdateService(ServiceEntity service) {
        return serviceRepository.save(service);
    }

    @Transactional
    public void deleteService(Long id) {
        serviceRepository.deleteById(id);
    }
}
