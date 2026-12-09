package com.curovia.service;

import com.curovia.dto.ConstraintRequestDTO;
import com.curovia.entity.ExtractedInstruction;
import com.curovia.entity.InstructionConfirmation;
import com.curovia.entity.Provider;
import com.curovia.entity.ServiceEntity;
import com.curovia.entity.ServicePrice;
import com.curovia.repository.InstructionConfirmationRepository;
import com.curovia.repository.ProviderRepository;
import com.curovia.repository.ServicePriceRepository;
import com.curovia.repository.ServiceRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static com.curovia.entity.ExtractedInstruction.ItemType.DIAGNOSTIC_TEST;
import static com.curovia.entity.ExtractedInstruction.ItemType.MEDICATION;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CarePlanningServiceTest {
    @Mock private InstructionConfirmationRepository confirmations;
    @Mock private ProviderRepository providers;
    @Mock private ServiceRepository services;
    @Mock private ServicePriceRepository prices;
    @InjectMocks private CarePlanningService planner;

    @Test
    void medicineOnlyPrescriptionCannotGenerateDiagnosticPlan() {
        when(confirmations.findConfirmedByDocumentId(1L)).thenReturn(List.of(
                confirmed(MEDICATION, "Tab. Maxima"),
                confirmed(DIAGNOSTIC_TEST, "1. Tab. Maxima")));

        var error = assertThrows(IllegalStateException.class,
                () -> planner.generateFeasiblePlans(1L, new ConstraintRequestDTO()));
        assertEquals("No confirmed diagnostic tests in this prescription.", error.getMessage());
        verifyNoInteractions(providers, services, prices);
    }

    @Test
    void mixedPrescriptionCreatesOnlyTheConfirmedTest() {
        when(confirmations.findConfirmedByDocumentId(1L)).thenReturn(List.of(
                confirmed(MEDICATION, "Tab. Maxima"),
                confirmed(DIAGNOSTIC_TEST, "CBC")));
        var test = new ServiceEntity();
        test.setId(2L);
        test.setServiceName("Complete Blood Count");
        when(services.findByServiceCode("TEST-CBC")).thenReturn(Optional.of(test));
        var center = new Provider();
        center.setId(3L);
        center.setName("QA center");
        center.setArea("Dhanmondi");
        when(providers.findByIsActiveTrue()).thenReturn(List.of(center));
        var price = new ServicePrice();
        price.setPrice(new BigDecimal("500"));
        price.setIsAvailable(true);
        when(prices.findByProviderIdAndServiceId(3L, 2L)).thenReturn(Optional.of(price));

        var plans = planner.generateFeasiblePlans(1L, new ConstraintRequestDTO());
        assertEquals(List.of("Complete Blood Count"), plans.get(0).getTaskDrafts().stream()
                .map(CarePlanningService.CareTaskDraft::getTaskName)
                .toList());
    }

    private InstructionConfirmation confirmed(ExtractedInstruction.ItemType type, String name) {
        var instruction = new ExtractedInstruction();
        instruction.setItemType(type);
        instruction.setItemName(name);
        var confirmation = new InstructionConfirmation();
        confirmation.setInstruction(instruction);
        confirmation.setUserEditedName(name);
        confirmation.setConfirmationStatus(InstructionConfirmation.ConfirmationStatus.CONFIRMED);
        return confirmation;
    }
}
