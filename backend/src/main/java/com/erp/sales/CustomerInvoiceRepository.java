package com.erp.sales;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.List;

public interface CustomerInvoiceRepository extends JpaRepository<CustomerInvoice, Long>, JpaSpecificationExecutor<CustomerInvoice> {
    List<CustomerInvoice> findAllByOrderByIdDesc();
    List<CustomerInvoice> findByDocumentTypeOrderByIdDesc(String documentType);
}
