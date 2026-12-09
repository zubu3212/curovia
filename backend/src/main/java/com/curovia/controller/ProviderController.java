package com.curovia.controller;

import com.curovia.dto.ApiResponse;
import com.curovia.entity.Provider;
import com.curovia.service.ProviderService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/providers")
@CrossOrigin(origins = "*", maxAge = 3600)
public class ProviderController {

    private final ProviderService providerService;

    public ProviderController(ProviderService providerService) {
        this.providerService = providerService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<Provider>>> getProviders(
            @RequestParam(value = "query", required = false) String query,
            @RequestParam(value = "area", required = false) String area) {
        List<Provider> list = providerService.searchProviders(query, area);
        return ResponseEntity.ok(ApiResponse.ok("Providers retrieved", list));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<Provider>> getProviderById(@PathVariable Long id) {
        return providerService.getProviderById(id)
                .map(p -> ResponseEntity.ok(ApiResponse.ok("Provider found", p)))
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Provider>> createProvider(@RequestBody Provider provider) {
        Provider saved = providerService.createOrUpdateProvider(provider);
        return ResponseEntity.ok(ApiResponse.ok("Provider saved successfully", saved));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Provider>> updateProvider(@PathVariable Long id, @RequestBody Provider provider) {
        provider.setId(id);
        Provider saved = providerService.createOrUpdateProvider(provider);
        return ResponseEntity.ok(ApiResponse.ok("Provider updated successfully", saved));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Void>> deleteProvider(@PathVariable Long id) {
        providerService.deleteProvider(id);
        return ResponseEntity.ok(ApiResponse.ok("Provider deleted successfully", null));
    }
}
