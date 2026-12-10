package com.veridian.vpims.repository;

import com.veridian.vpims.model.Invoice;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface InvoiceRepository extends JpaRepository<Invoice, String> {
    List<Invoice> findByVendorId(String vendorId);
    List<Invoice> findByPoId(String poId);
}
