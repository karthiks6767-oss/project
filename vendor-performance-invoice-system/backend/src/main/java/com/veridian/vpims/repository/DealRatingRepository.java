package com.veridian.vpims.repository;

import com.veridian.vpims.model.DealRating;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface DealRatingRepository extends JpaRepository<DealRating, String> {
    Optional<DealRating> findByPoId(String poId);
    List<DealRating> findByVendorId(String vendorId);
}
