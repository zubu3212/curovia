package com.curovia.repository;

import com.curovia.entity.PatientMedication;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PatientMedicationRepository extends JpaRepository<PatientMedication, Long> {
    List<PatientMedication> findByPatientIdAndIsActiveTrueOrderBySequenceOrderAsc(Long patientId);
    List<PatientMedication> findByPrescriptionIdOrderBySequenceOrderAsc(Long prescriptionId);
}
