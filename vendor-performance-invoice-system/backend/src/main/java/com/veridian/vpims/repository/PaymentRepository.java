package com.veridian.vpims.repository;

import com.veridian.vpims.model.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, String> {
    List<Payment> findByVendorId(String vendorId);
    Optional<Payment> findByInvoiceId(String invoiceId);
    boolean existsByInvoiceId(String invoiceId);
}
