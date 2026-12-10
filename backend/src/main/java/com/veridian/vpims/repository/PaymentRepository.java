package com.veridian.vpims.repository;

import com.veridian.vpims.model.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface PaymentRepository extends JpaRepository<Payment, String> {
    List<Payment> findByVendorId(String vendorId);
    boolean existsByInvoiceId(String invoiceId);
}
