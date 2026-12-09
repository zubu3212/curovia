package com.curovia.controller;

import com.curovia.dto.ApiResponse;
import com.curovia.entity.ServicePrice;
import com.curovia.service.PriceService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/prices")
@CrossOrigin(origins = "*", maxAge = 3600)
public class PriceController {

    private final PriceService priceService;

    public PriceController(PriceService priceService) {
        this.priceService = priceService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<ServicePrice>>> getAllPrices() {
        return ResponseEntity.ok(ApiResponse.ok("Prices retrieved", priceService.getAllPrices()));
    }

    @GetMapping("/compare/{serviceId}")
    public ResponseEntity<ApiResponse<Map<String, Object>>> comparePrices(@PathVariable Long serviceId) {
        try {
            Map<String, Object> comparison = priceService.compareServicePrices(serviceId);
            return ResponseEntity.ok(ApiResponse.ok("Price comparison retrieved", comparison));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    @GetMapping("/provider/{providerId}")
    public ResponseEntity<ApiResponse<List<ServicePrice>>> getPricesForProvider(@PathVariable Long providerId) {
        List<ServicePrice> list = priceService.getPricesForProvider(providerId);
        return ResponseEntity.ok(ApiResponse.ok("Provider prices retrieved", list));
    }

    public static class UpdatePriceRequest {
        private Long providerId;
        private Long serviceId;
        private BigDecimal price;
        private BigDecimal discountPrice;
        private String dataSource;

        public Long getProviderId() { return providerId; }
        public void setProviderId(Long providerId) { this.providerId = providerId; }
        public Long getServiceId() { return serviceId; }
        public void setServiceId(Long serviceId) { this.serviceId = serviceId; }
        public BigDecimal getPrice() { return price; }
        public void setPrice(BigDecimal price) { this.price = price; }
        public BigDecimal getDiscountPrice() { return discountPrice; }
        public void setDiscountPrice(BigDecimal discountPrice) { this.discountPrice = discountPrice; }
        public String getDataSource() { return dataSource; }
        public void setDataSource(String dataSource) { this.dataSource = dataSource; }
    }

    @PostMapping("/update")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<ServicePrice>> updatePrice(@RequestBody UpdatePriceRequest request) {
        if (request.getProviderId() == null || request.getProviderId() <= 0
                || request.getServiceId() == null || request.getServiceId() <= 0
                || request.getPrice() == null || request.getPrice().signum() <= 0) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Select a provider, a service, and a positive price"));
        }
        BigDecimal discount = request.getDiscountPrice();
        if (discount != null && (discount.signum() < 0 || discount.compareTo(request.getPrice()) > 0)) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Discounted price must be between zero and the regular price"));
        }
        ServicePrice updated = priceService.updatePrice(
                request.getProviderId(),
                request.getServiceId(),
                request.getPrice(),
                request.getDiscountPrice(),
                request.getDataSource());
        return ResponseEntity.ok(ApiResponse.ok("Price record updated successfully", updated));
    }
}
