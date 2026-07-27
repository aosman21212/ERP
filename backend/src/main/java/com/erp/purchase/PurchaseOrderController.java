package com.erp.purchase;

import com.erp.common.list.ListQueryParser;
import com.erp.common.list.ListQueryRequest;
import com.erp.common.list.ListQuerySupport;
import com.erp.purchase.dto.PurchaseOrderDto;
import com.erp.purchase.dto.VendorBillDto;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/purchase-orders")
public class PurchaseOrderController {

    private final PurchaseService service;
    private final ListQueryParser listQueryParser;

    public PurchaseOrderController(PurchaseService service, ListQueryParser listQueryParser) {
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
    public PurchaseOrderDto get(@PathVariable Long id) {
        return service.getOrder(id);
    }

    @PostMapping
    public PurchaseOrderDto create(@RequestBody PurchaseOrderDto dto) {
        return service.createOrder(dto);
    }

    @PutMapping("/{id}")
    public PurchaseOrderDto update(@PathVariable Long id, @RequestBody PurchaseOrderDto dto) {
        return service.updateOrder(id, dto);
    }

    @PostMapping("/{id}/confirm")
    public PurchaseOrderDto confirm(@PathVariable Long id) {
        return service.confirmOrder(id);
    }

    @PostMapping("/{id}/cancel")
    public PurchaseOrderDto cancel(@PathVariable Long id) {
        return service.cancelOrder(id);
    }

    @PostMapping("/{id}/bill")
    public VendorBillDto bill(@PathVariable Long id) {
        return service.createBillFromOrder(id);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        service.deleteOrder(id);
    }
}
