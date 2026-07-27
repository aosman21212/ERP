package com.erp.masterdata;

import com.erp.common.list.ListQueryParser;
import com.erp.common.list.ListQueryRequest;
import com.erp.common.list.ListQuerySupport;
import com.erp.masterdata.dto.ProductDto;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/products")
public class ProductController {

    private final ProductService service;
    private final ListQueryParser listQueryParser;

    public ProductController(ProductService service, ListQueryParser listQueryParser) {
        this.service = service;
        this.listQueryParser = listQueryParser;
    }

    @GetMapping
    public Object list(ListQueryRequest queryRequest) {
        var query = queryRequest.toParams(listQueryParser);
        if (ListQuerySupport.hasQuery(query)) {
            return service.list(query);
        }
        return service.list();
    }

    @GetMapping("/{id}")
    public ProductDto get(@PathVariable Long id) {
        return service.get(id);
    }

    @PostMapping
    public ProductDto create(@RequestBody ProductDto dto) {
        return service.create(dto);
    }

    @PutMapping("/{id}")
    public ProductDto update(@PathVariable Long id, @RequestBody ProductDto dto) {
        return service.update(id, dto);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}
