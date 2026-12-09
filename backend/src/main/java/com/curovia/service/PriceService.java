package com.curovia.service;

import com.curovia.entity.Provider;
import com.curovia.entity.ServiceEntity;
import com.curovia.entity.ServicePrice;
import com.curovia.repository.ProviderRepository;
import com.curovia.repository.ServicePriceRepository;
import com.curovia.repository.ServiceRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;

@Service
public class PriceService {

    private final ServicePriceRepository priceRepository;
    private final ServiceRepository serviceRepository;
    private final ProviderRepository providerRepository;

    public PriceService(ServicePriceRepository priceRepository,
                        ServiceRepository serviceRepository,
                        ProviderRepository providerRepository) {
        this.priceRepository = priceRepository;
        this.serviceRepository = serviceRepository;
        this.providerRepository = providerRepository;
    }

    public List<ServicePrice> getAllPrices() {
        return priceRepository.findAll();
    }

    public List<ServicePrice> getPricesForService(Long serviceId) {
        return priceRepository.findPricesForServiceRanked(serviceId);
    }

    public List<ServicePrice> getPricesForProvider(Long providerId) {
        return priceRepository.findByProviderIdAndIsAvailableTrue(providerId);
    }

    public Map<String, Object> compareServicePrices(Long serviceId) {
        ServiceEntity service = serviceRepository.findById(serviceId)
                .orElseThrow(() -> new IllegalArgumentException("Service not found: " + serviceId));

        List<ServicePrice> prices = priceRepository.findPricesForServiceRanked(serviceId);

        Map<String, Object> response = new HashMap<>();
        response.put("serviceId", service.getId());
        response.put("serviceName", service.getServiceName());
        response.put("category", service.getCategory());
        response.put("fastingRequired", service.getFastingRequired());
        response.put("preparationNotes", service.getPreparationNotes());

        List<Map<String, Object>> providerPrices = new ArrayList<>();
        BigDecimal lowestPrice = null;
        BigDecimal highestPrice = null;

        for (ServicePrice sp : prices) {
            BigDecimal effectivePrice = sp.getDiscountPrice() != null ? sp.getDiscountPrice() : sp.getPrice();
            if (lowestPrice == null || effectivePrice.compareTo(lowestPrice) < 0) {
                lowestPrice = effectivePrice;
            }
            if (highestPrice == null || effectivePrice.compareTo(highestPrice) > 0) {
                highestPrice = effectivePrice;
            }

            Map<String, Object> item = new HashMap<>();
            item.put("priceId", sp.getId());
            item.put("providerId", sp.getProvider().getId());
            item.put("providerName", sp.getProvider().getName());
            item.put("area", sp.getProvider().getArea());
            item.put("rating", sp.getProvider().getRating());
            item.put("regularPrice", sp.getPrice());
            item.put("discountPrice", sp.getDiscountPrice());
            item.put("effectivePrice", effectivePrice);
            item.put("currency", sp.getCurrency());
            item.put("verificationDate", sp.getLastVerifiedDate());
            item.put("dataSource", sp.getDataSource());
            item.put("isAvailable", sp.getIsAvailable());
            providerPrices.add(item);
        }

        response.put("providers", providerPrices);
        response.put("lowestPrice", lowestPrice != null ? lowestPrice : BigDecimal.ZERO);
        response.put("highestPrice", highestPrice != null ? highestPrice : BigDecimal.ZERO);

        return response;
    }

    @Transactional
    public ServicePrice updatePrice(Long providerId, Long serviceId, BigDecimal price, BigDecimal discountPrice, String dataSource) {
        Provider provider = providerRepository.findById(providerId)
                .orElseThrow(() -> new IllegalArgumentException("Provider not found"));
        ServiceEntity service = serviceRepository.findById(serviceId)
                .orElseThrow(() -> new IllegalArgumentException("Service not found"));

        ServicePrice servicePrice = priceRepository.findByProviderIdAndServiceId(providerId, serviceId)
                .orElseGet(() -> {
                    ServicePrice sp = new ServicePrice();
                    sp.setProvider(provider);
                    sp.setService(service);
                    return sp;
                });

        servicePrice.setPrice(price);
        servicePrice.setDiscountPrice(discountPrice);
        servicePrice.setLastVerifiedDate(LocalDate.now());
        if (dataSource != null) {
            servicePrice.setDataSource(dataSource);
        }
        servicePrice.setIsAvailable(true);

        return priceRepository.save(servicePrice);
    }
}
