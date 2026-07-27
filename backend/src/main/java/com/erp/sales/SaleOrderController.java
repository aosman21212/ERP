package com.erp.sales;

import com.erp.common.list.ListQueryParser;
import com.erp.common.list.ListQueryRequest;
import com.erp.common.list.ListQuerySupport;
import com.erp.sales.dto.CustomerInvoiceDto;
import com.erp.sales.dto.SaleOrderDto;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/sale-orders")
public class SaleOrderController {

    private final SalesService service;
    private final ListQueryParser listQueryParser;

    public SaleOrderController(SalesService service, ListQueryParser listQueryParser) {
        this.service = service;
        this.listQueryParser = listQueryParser;
    }

    @GetMapping
    public Object list(ListQueryRequest queryRequest) {
        var query = queryRequest.toParams(listQueryParser);
        if (ListQuerySupport.hasQuery(query)) {
            return service.listOrders(query);
        }
        return service.listOrders();
    }

    @GetMapping("/{id}")
    public SaleOrderDto get(@PathVariable Long id) {
        return service.getOrder(id);
    }

    @PostMapping
    public SaleOrderDto create(@RequestBody SaleOrderDto dto) {
        return service.createOrder(dto);
    }

    @PutMapping("/{id}")
    public SaleOrderDto update(@PathVariable Long id, @RequestBody SaleOrderDto dto) {
        return service.updateOrder(id, dto);
    }

    @PostMapping("/{id}/confirm")
    public SaleOrderDto confirm(@PathVariable Long id) {
        return service.confirmOrder(id);
    }

    @PostMapping("/{id}/cancel")
    public SaleOrderDto cancel(@PathVariable Long id) {
        return service.cancelOrder(id);
    }

    @PostMapping("/{id}/invoice")
    public CustomerInvoiceDto invoice(@PathVariable Long id) {
        return service.createInvoiceFromOrder(id);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        service.deleteOrder(id);
    }
}
