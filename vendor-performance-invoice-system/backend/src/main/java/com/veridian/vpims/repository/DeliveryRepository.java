package com.veridian.vpims.repository;

import com.veridian.vpims.model.Delivery;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface DeliveryRepository extends JpaRepository<Delivery, String> {
    List<Delivery> findByVendorId(String vendorId);
    Optional<Delivery> findByPoId(String poId);
}
