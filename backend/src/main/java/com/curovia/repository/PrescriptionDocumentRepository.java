package com.curovia.repository;

import com.curovia.entity.PrescriptionDocument;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.stereotype.Repository;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;

@Repository
public interface PrescriptionDocumentRepository extends JpaRepository<PrescriptionDocument, Long> {
    List<PrescriptionDocument> findByPatientIdOrderByCreatedAtDesc(Long patientId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<PrescriptionDocument> findByIdAndPatientId(Long id, Long patientId);
}
