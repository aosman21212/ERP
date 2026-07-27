package com.erp.accounting;

import com.erp.accounting.dto.AccountListDto;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/accounts")
public class AccountController {

    private final AccountService service;

    public AccountController(AccountService service) {
        this.service = service;
    }

    @GetMapping
    public List<AccountListDto> list() {
        return service.listWithBalances();
    }

    /** Legacy flat list for internal/cache consumers. */
    @GetMapping("/raw")
    public List<Account> listRaw() {
        return service.list();
    }

    @PostMapping
    public Account create(@RequestBody Account account) {
        return service.create(account);
    }

    @PutMapping("/{id}")
    public Account update(@PathVariable Long id, @RequestBody Account account) {
        return service.update(id, account);
    }

    @PatchMapping("/{id}/reconcile")
    public Account toggleReconcile(@PathVariable Long id, @RequestBody Map<String, Boolean> body) {
        boolean enabled = Boolean.TRUE.equals(body.get("allowReconciliation"));
        return service.setAllowReconciliation(id, enabled);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}
