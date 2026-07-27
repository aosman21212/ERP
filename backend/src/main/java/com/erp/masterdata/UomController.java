package com.erp.masterdata;

import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/uom")
public class UomController {

    private final UomService service;

    public UomController(UomService service) {
        this.service = service;
    }

    @GetMapping
    public List<Uom> list() {
        return service.list();
    }

    @PostMapping
    public Uom create(@RequestBody Uom uom) {
        return service.create(uom);
    }

    @PutMapping("/{id}")
    public Uom update(@PathVariable Long id, @RequestBody Uom uom) {
        return service.update(id, uom);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}
