package com.erp.masterdata;

import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/taxes")
public class TaxController {

    private final TaxService service;

    public TaxController(TaxService service) {
        this.service = service;
    }

    @GetMapping
    public List<Tax> list() {
        return service.list();
    }

    @PostMapping
    public Tax create(@RequestBody Tax tax) {
        return service.create(tax);
    }

    @PutMapping("/{id}")
    public Tax update(@PathVariable Long id, @RequestBody Tax tax) {
        return service.update(id, tax);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}
