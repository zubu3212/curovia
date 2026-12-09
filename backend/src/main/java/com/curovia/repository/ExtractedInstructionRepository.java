package com.curovia.repository;

import com.curovia.entity.ExtractedInstruction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface ExtractedInstructionRepository extends JpaRepository<ExtractedInstruction, Long> {
    List<ExtractedInstruction> findByDocumentId(Long documentId);
    List<ExtractedInstruction> findByDocumentIdAndIsUncertain(Long documentId, Boolean isUncertain);
}
