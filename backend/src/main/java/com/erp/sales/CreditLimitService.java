package com.erp.sales;

import com.erp.common.BadRequestException;
import com.erp.masterdata.Partner;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

@Service
public class CreditLimitService {

    private final CustomerInvoiceRepository invoiceRepository;
    private final SaleOrderRepository saleOrderRepository;

    public CreditLimitService(CustomerInvoiceRepository invoiceRepository,
                              SaleOrderRepository saleOrderRepository) {
        this.invoiceRepository = invoiceRepository;
        this.saleOrderRepository = saleOrderRepository;
    }

    @Transactional(readOnly = true)
    public BigDecimal openExposure(Long partnerId) {
        BigDecimal openInvoices = invoiceRepository.findAllByOrderByIdDesc().stream()
                .filter(i -> i.getPartner() != null && partnerId.equals(i.getPartner().getId()))
                .filter(i -> "INVOICE".equals(i.getDocumentType()))
                .filter(i -> "POSTED".equals(i.getState()))
                .map(CustomerInvoice::getAmountTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal confirmedOrders = saleOrderRepository.findAllByOrderByIdDesc().stream()
                .filter(o -> o.getPartner() != null && partnerId.equals(o.getPartner().getId()))
                .filter(o -> "CONFIRMED".equals(o.getState()) || "SALE".equals(o.getState()))
                .filter(o -> invoiceRepository.findAllByOrderByIdDesc().stream()
                        .noneMatch(inv -> inv.getSaleOrder() != null && o.getId().equals(inv.getSaleOrder().getId())
                                && "POSTED".equals(inv.getState())))
                .map(SaleOrder::getAmountTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return openInvoices.add(confirmedOrders);
    }

    public void assertWithinLimit(Partner partner, BigDecimal additionalAmount) {
        if (partner == null) return;
        BigDecimal limit = partner.getCreditLimit();
        if (limit == null || limit.signum() <= 0) return;
        BigDecimal exposure = openExposure(partner.getId());
        BigDecimal add = additionalAmount != null ? additionalAmount : BigDecimal.ZERO;
        if (exposure.add(add).compareTo(limit) > 0) {
            throw new BadRequestException(
                    "Credit limit exceeded for " + partner.getName()
                            + ": limit " + limit + ", exposure " + exposure.add(add));
        }
    }
}
