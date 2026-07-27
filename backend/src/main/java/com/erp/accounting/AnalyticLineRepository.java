package com.erp.accounting;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface AnalyticLineRepository extends JpaRepository<AnalyticLine, Long> {
    List<AnalyticLine> findAllByOrderByIdDesc();

    @Query("""
        SELECT l FROM AnalyticLine l
        JOIN FETCH l.analyticAccount
        ORDER BY l.id DESC
        """)
    List<AnalyticLine> findAllWithAccount();
}
