package com.curovia.repository;

import com.curovia.entity.Provider;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface ProviderRepository extends JpaRepository<Provider, Long> {
    List<Provider> findByIsActiveTrue();
    List<Provider> findByAreaIgnoreCaseAndIsActiveTrue(String area);
    
    @Query("SELECT p FROM Provider p WHERE p.isActive = true AND (LOWER(p.name) LIKE LOWER(CONCAT('%', :query, '%')) OR LOWER(p.area) LIKE LOWER(CONCAT('%', :query, '%')))")
    List<Provider> searchActiveProviders(@Param("query") String query);
}
