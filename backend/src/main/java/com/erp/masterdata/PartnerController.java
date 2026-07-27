package com.erp.masterdata;

import com.erp.common.list.ListQueryParser;
import com.erp.common.list.ListQueryRequest;
import com.erp.common.list.ListQuerySupport;
import com.erp.masterdata.dto.PartnerDto;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/partners")
public class PartnerController {

    private final PartnerService service;
    private final ListQueryParser listQueryParser;

    public PartnerController(PartnerService service, ListQueryParser listQueryParser) {
        this.service = service;
        this.listQueryParser = listQueryParser;
    }

    @GetMapping
    public Object list(
            @RequestParam(required = false) String type,
            ListQueryRequest queryRequest) {
        var query = queryRequest.toParams(listQueryParser);
        if (ListQuerySupport.hasQuery(query)) {
            return service.list(type, query);
        }
        return service.list(type);
    }

    @GetMapping("/{id}")
    public PartnerDto get(@PathVariable Long id) {
        return service.get(id);
    }

    @PostMapping
    public PartnerDto create(@RequestBody PartnerDto dto) {
        return service.create(dto);
    }

    @PutMapping("/{id}")
    public PartnerDto update(@PathVariable Long id, @RequestBody PartnerDto dto) {
        return service.update(id, dto);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}
