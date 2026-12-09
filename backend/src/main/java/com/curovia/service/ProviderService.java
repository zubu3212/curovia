package com.curovia.service;

import com.curovia.entity.Provider;
import com.curovia.repository.ProviderRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Service
public class ProviderService {

    private final ProviderRepository providerRepository;

    public ProviderService(ProviderRepository providerRepository) {
        this.providerRepository = providerRepository;
    }

    public List<Provider> getAllActiveProviders() {
        return providerRepository.findByIsActiveTrue();
    }

    public List<Provider> searchProviders(String query, String area) {
        if (query != null && !query.trim().isEmpty()) {
            return providerRepository.searchActiveProviders(query.trim());
        }
        if (area != null && !area.trim().isEmpty() && !area.equalsIgnoreCase("ALL")) {
            return providerRepository.findByAreaIgnoreCaseAndIsActiveTrue(area.trim());
        }
        return providerRepository.findByIsActiveTrue();
    }

    public Optional<Provider> getProviderById(Long id) {
        return providerRepository.findById(id);
    }

    @Transactional
    public Provider createOrUpdateProvider(Provider provider) {
        if (provider.getVerificationDate() == null) {
            provider.setVerificationDate(LocalDate.now());
        }
        return providerRepository.save(provider);
    }

    @Transactional
    public void deleteProvider(Long id) {
        providerRepository.deleteById(id);
    }
}
