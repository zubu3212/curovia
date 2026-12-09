package com.curovia.controller;

import com.curovia.config.JwtAuthenticationFilter;
import com.curovia.config.JwtTokenProvider;
import com.curovia.config.SecurityConfig;
import com.curovia.config.UserDetailsServiceImpl;
import com.curovia.entity.Provider;
import com.curovia.entity.ServiceEntity;
import com.curovia.entity.ServicePrice;
import com.curovia.entity.User;
import com.curovia.service.AdminService;
import com.curovia.service.DiagnosticService;
import com.curovia.service.PriceService;
import com.curovia.service.ProviderService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest({AdminController.class, ProviderController.class, ServiceController.class, PriceController.class})
@Import({SecurityConfig.class, JwtAuthenticationFilter.class})
class AdminRoutesTest {
    @Autowired private MockMvc mvc;
    @MockitoBean private JwtTokenProvider jwtTokenProvider;
    @MockitoBean private UserDetailsServiceImpl userDetailsService;
    @MockitoBean private AdminService adminService;
    @MockitoBean private ProviderService providerService;
    @MockitoBean private DiagnosticService diagnosticService;
    @MockitoBean private PriceService priceService;

    @Test
    @WithMockUser(roles = "ADMIN")
    void dashboardListsMetricsAndUsersAndTogglesAccountStatus() throws Exception {
        User account = new User();
        account.setId(5L);
        account.setPasswordHash("test-only-value");
        account.setIsActive(false);
        when(adminService.getSystemMetrics()).thenReturn(Map.of("totalUsers", 1));
        when(adminService.getAllUsers()).thenReturn(List.of(account));
        when(adminService.toggleUserStatus(5L)).thenReturn(account);

        mvc.perform(get("/api/admin/metrics")).andExpect(jsonPath("$.data.totalUsers").value(1));
        mvc.perform(get("/api/admin/users")).andExpect(jsonPath("$.data[0].passwordHash").doesNotExist());
        mvc.perform(patch("/api/admin/users/5/toggle-status"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.isActive").value(false));
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void providerAndServiceCatalogSupportAddEditAndDelete() throws Exception {
        when(providerService.createOrUpdateProvider(any(Provider.class)))
                .thenAnswer(call -> call.getArgument(0));
        when(diagnosticService.createOrUpdateService(any(ServiceEntity.class)))
                .thenAnswer(call -> call.getArgument(0));

        String provider = "{\"name\":\"Local QA center\"}";
        String service = "{\"serviceName\":\"Local QA service\"}";
        mvc.perform(post("/api/providers").contentType(APPLICATION_JSON).content(provider))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.name").value("Local QA center"));
        mvc.perform(put("/api/providers/5").contentType(APPLICATION_JSON).content(provider))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.id").value(5));
        mvc.perform(delete("/api/providers/5")).andExpect(status().isOk());
        verify(providerService).deleteProvider(5L);

        mvc.perform(post("/api/services").contentType(APPLICATION_JSON).content(service))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.serviceName").value("Local QA service"));
        mvc.perform(put("/api/services/7").contentType(APPLICATION_JSON).content(service))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.id").value(7));
        mvc.perform(delete("/api/services/7")).andExpect(status().isOk());
        verify(diagnosticService).deleteService(7L);
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void priceEditAcceptsAValidDiscountAndRejectsInvalidAmounts() throws Exception {
        mvc.perform(post("/api/prices/update").contentType(APPLICATION_JSON)
                .content(priceRequest(-1, 0))).andExpect(status().isBadRequest());
        mvc.perform(post("/api/prices/update").contentType(APPLICATION_JSON)
                .content(priceRequest(100, 101))).andExpect(status().isBadRequest());
        verifyNoInteractions(priceService);

        when(priceService.updatePrice(5L, 7L, new BigDecimal("100"), new BigDecimal("80"), "QA tariff"))
                .thenReturn(new ServicePrice());
        mvc.perform(post("/api/prices/update").contentType(APPLICATION_JSON)
                .content(priceRequest(100, 80))).andExpect(status().isOk());
        verify(priceService).updatePrice(5L, 7L, new BigDecimal("100"), new BigDecimal("80"), "QA tariff");
    }

    @Test
    @WithMockUser(roles = "PATIENT")
    void patientCanReadCatalogButCannotUseAdminDashboard() throws Exception {
        mvc.perform(get("/api/providers")).andExpect(status().isOk());
        mvc.perform(get("/api/admin/metrics")).andExpect(status().isForbidden());
        verifyNoInteractions(adminService);
    }

    private String priceRequest(int price, int discount) {
        return """
                {"providerId":5,"serviceId":7,"price":%d,"discountPrice":%d,"dataSource":"QA tariff"}
                """.formatted(price, discount);
    }
}
