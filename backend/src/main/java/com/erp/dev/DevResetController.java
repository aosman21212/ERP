package com.erp.dev;

import com.erp.audit.AuditService;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.cache.CacheManager;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/reset-data")
@ConditionalOnProperty(name = "erp.dev.reset-enabled", havingValue = "true")
public class DevResetController {

    private final DataResetService dataResetService;
    private final CacheManager cacheManager;
    private final AuditService auditService;

    public DevResetController(DataResetService dataResetService,
                              CacheManager cacheManager,
                              AuditService auditService) {
        this.dataResetService = dataResetService;
        this.cacheManager = cacheManager;
        this.auditService = auditService;
    }

    @GetMapping("/status")
    public ResetStatusDto status() {
        return new ResetStatusDto(true, List.of(ResetMode.TRANSACTIONS.name(), ResetMode.ALL.name()));
    }

    @PostMapping
    public ResponseEntity<Map<String, String>> reset(@RequestBody ResetDataRequest request) {
        if (request.mode() == null) {
            throw new com.erp.common.BadRequestException("mode is required");
        }
        dataResetService.validateConfirm(request.confirm());
        dataResetService.reset(request.mode());
        auditService.log("DataReset", request.mode().name(), "RESET", "confirm=" + request.confirm());
        evictAllCaches();
        return ResponseEntity.ok(Map.of(
                "message", "Data reset complete",
                "mode", request.mode().name()
        ));
    }

    private void evictAllCaches() {
        cacheManager.getCacheNames().forEach(name -> {
            var cache = cacheManager.getCache(name);
            if (cache != null) {
                cache.clear();
            }
        });
    }
}
