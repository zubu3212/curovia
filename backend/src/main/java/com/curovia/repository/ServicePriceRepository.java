package com.curovia.repository;

import com.curovia.entity.ServicePrice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface ServicePriceRepository extends JpaRepository<ServicePrice, Long> {
    List<ServicePrice> findByProviderIdAndIsAvailableTrue(Long providerId);
    List<ServicePrice> findByServiceIdAndIsAvailableTrue(Long serviceId);
    Optional<ServicePrice> findByProviderIdAndServiceId(Long providerId, Long serviceId);

    @Query("SELECT sp FROM ServicePrice sp JOIN FETCH sp.provider p JOIN FETCH sp.service s WHERE sp.service.id = :serviceId AND sp.isAvailable = true ORDER BY COALESCE(sp.discountPrice, sp.price) ASC")
    List<ServicePrice> findPricesForServiceRanked(@Param("serviceId") Long serviceId);

    @Query("SELECT sp FROM ServicePrice sp JOIN FETCH sp.provider p JOIN FETCH sp.service s WHERE sp.provider.id = :providerId AND sp.service.id IN :serviceIds AND sp.isAvailable = true")
    List<ServicePrice> findByProviderAndServices(@Param("providerId") Long providerId, @Param("serviceIds") List<Long> serviceIds);
}
