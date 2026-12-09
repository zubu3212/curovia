package com.curovia.repository;

import com.curovia.entity.InstructionConfirmation;
import com.curovia.entity.ExtractedInstruction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface InstructionConfirmationRepository extends JpaRepository<InstructionConfirmation, Long> {
    Optional<InstructionConfirmation> findByInstructionId(Long instructionId);
    List<InstructionConfirmation> findByPatientId(Long patientId);
    @EntityGraph(attributePaths = {"instruction", "instruction.document"})
    Optional<InstructionConfirmation> findFirstByPatientIdAndInstructionItemTypeInAndConfirmationStatusInOrderByConfirmedAtDescIdDesc(
            Long patientId, List<ExtractedInstruction.ItemType> types,
            List<InstructionConfirmation.ConfirmationStatus> statuses);

    @Query("SELECT ic FROM InstructionConfirmation ic WHERE ic.instruction.document.id = :documentId")
    List<InstructionConfirmation> findByDocumentId(@Param("documentId") Long documentId);

    @Query("""
            SELECT ic FROM InstructionConfirmation ic
            JOIN FETCH ic.instruction instruction
            WHERE instruction.document.id = :documentId
              AND ic.confirmationStatus IN ('CONFIRMED', 'EDITED')
            """)
    List<InstructionConfirmation> findConfirmedByDocumentId(@Param("documentId") Long documentId);

    @Query("""
            SELECT ic FROM InstructionConfirmation ic
            JOIN FETCH ic.instruction instruction
            JOIN FETCH instruction.document document
            WHERE document.patient.id = :patientId
              AND instruction.itemType = 'DIAGNOSTIC_TEST'
              AND ic.confirmationStatus IN ('CONFIRMED', 'EDITED')
            ORDER BY document.createdAt DESC, document.id DESC
            """)
    List<InstructionConfirmation> findConfirmedTestsForPatient(@Param("patientId") Long patientId);
}
