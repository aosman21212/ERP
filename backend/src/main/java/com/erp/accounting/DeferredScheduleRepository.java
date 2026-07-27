package com.erp.accounting;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DeferredScheduleRepository extends JpaRepository<DeferredSchedule, Long> {
    List<DeferredSchedule> findAllByOrderByIdDesc();
}
