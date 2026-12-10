package com.veridian.vpims.repository;

import com.veridian.vpims.model.GoodsReceipt;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface GoodsReceiptRepository extends JpaRepository<GoodsReceipt, String> {
    Optional<GoodsReceipt> findByPoId(String poId);
}
