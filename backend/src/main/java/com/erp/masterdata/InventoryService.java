package com.erp.masterdata;

import com.erp.accounting.AccountingService;
import com.erp.accounting.JournalEntryLine;
import com.erp.sales.CustomerInvoiceLine;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

/** Odoo-style inventory valuation: COGS + stock on customer invoice post. */
@Service
public class InventoryService {

    private final ProductRepository productRepository;
    private final StockMoveRepository stockMoveRepository;
    private final AccountingService accountingService;

    public InventoryService(ProductRepository productRepository,
                            StockMoveRepository stockMoveRepository,
                            AccountingService accountingService) {
        this.productRepository = productRepository;
        this.stockMoveRepository = stockMoveRepository;
        this.accountingService = accountingService;
    }

    @Transactional
    public List<JournalEntryLine> cogsLinesForInvoiceLines(List<CustomerInvoiceLine> lines,
                                                           LocalDate moveDate,
                                                           String reference) {
        List<JournalEntryLine> result = new ArrayList<>();
        for (CustomerInvoiceLine line : lines) {
            if (line.getProduct() == null || !line.getProduct().isStorable()) continue;
            Product p = productRepository.findById(line.getProduct().getId()).orElse(null);
            if (p == null || !p.isStorable()) continue;

            BigDecimal qty = line.getQuantity();
            BigDecimal cost = p.getCostPrice().multiply(qty).setScale(2, RoundingMode.HALF_UP);
            if (cost.signum() <= 0) continue;

            if (p.getQtyOnHand().compareTo(qty) < 0) {
                qty = p.getQtyOnHand().max(BigDecimal.ZERO);
                cost = p.getCostPrice().multiply(qty).setScale(2, RoundingMode.HALF_UP);
            }
            if (cost.signum() <= 0) continue;

            p.setQtyOnHand(p.getQtyOnHand().subtract(qty));
            productRepository.save(p);

            StockMove move = new StockMove();
            move.setProduct(p);
            move.setQuantity(qty.negate());
            move.setUnitCost(p.getCostPrice());
            move.setMoveType("OUT");
            move.setReference(reference);
            move.setMoveDate(moveDate != null ? moveDate : LocalDate.now());
            stockMoveRepository.save(move);

            result.add(accountingService.line(
                    accountingService.account(AccountingService.ACC_COGS), null,
                    "COGS " + p.getName(), cost, BigDecimal.ZERO));
            result.add(accountingService.line(
                    accountingService.account(AccountingService.ACC_STOCK), null,
                    "Stock " + p.getName(), BigDecimal.ZERO, cost));
        }
        return result;
    }
}
