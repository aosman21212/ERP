package com.erp.purchase;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.List;

public interface VendorBillRepository extends JpaRepository<VendorBill, Long>, JpaSpecificationExecutor<VendorBill> {
    List<VendorBill> findAllByOrderByIdDesc();
    List<VendorBill> findByDocumentTypeOrderByIdDesc(String documentType);
}
