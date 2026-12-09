package com.curovia.controller;

import com.curovia.dto.ApiResponse;
import com.curovia.entity.ServiceEntity;
import com.curovia.service.DiagnosticService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/services")
@CrossOrigin(origins = "*", maxAge = 3600)
public class ServiceController {

    private final DiagnosticService diagnosticService;

    public ServiceController(DiagnosticService diagnosticService) {
        this.diagnosticService = diagnosticService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<ServiceEntity>>> getAllServices(
            @RequestParam(value = "category", required = false) ServiceEntity.Category category) {
        List<ServiceEntity> list = (category != null)
                ? diagnosticService.getServicesByCategory(category)
                : diagnosticService.getAllServices();
        return ResponseEntity.ok(ApiResponse.ok("Services retrieved", list));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ServiceEntity>> getServiceById(@PathVariable Long id) {
        return diagnosticService.getServiceById(id)
                .map(s -> ResponseEntity.ok(ApiResponse.ok("Service found", s)))
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<ServiceEntity>> createService(@RequestBody ServiceEntity service) {
        ServiceEntity saved = diagnosticService.createOrUpdateService(service);
        return ResponseEntity.ok(ApiResponse.ok("Service created successfully", saved));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<ServiceEntity>> updateService(@PathVariable Long id, @RequestBody ServiceEntity service) {
        service.setId(id);
        ServiceEntity saved = diagnosticService.createOrUpdateService(service);
        return ResponseEntity.ok(ApiResponse.ok("Service updated successfully", saved));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Void>> deleteService(@PathVariable Long id) {
        diagnosticService.deleteService(id);
        return ResponseEntity.ok(ApiResponse.ok("Service deleted successfully", null));
    }
}
