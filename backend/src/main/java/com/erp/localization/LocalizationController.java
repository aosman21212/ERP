package com.erp.localization;

import com.erp.accounting.AccountingExtendedService;
import com.erp.accounting.dto.CompanySettingsDto;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/localization")
public class LocalizationController {

    private final LocalizationService service;
    private final AccountingExtendedService accountingExtendedService;

    public LocalizationController(LocalizationService service,
                                  AccountingExtendedService accountingExtendedService) {
        this.service = service;
        this.accountingExtendedService = accountingExtendedService;
    }

    @GetMapping("/packages")
    public List<LocalizationPackageDto> packages() {
        return service.listPackages();
    }

    @PostMapping("/apply")
    public CompanySettingsDto apply(@RequestBody ApplyLocalizationRequest request) {
        service.apply(request != null ? request.code() : null);
        return accountingExtendedService.getSettings();
    }
}
