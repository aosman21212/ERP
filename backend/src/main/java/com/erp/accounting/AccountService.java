package com.erp.accounting;

import com.erp.accounting.dto.AccountListDto;
import com.erp.cache.RedisCacheConfig;
import com.erp.common.BadRequestException;
import com.erp.common.NotFoundException;
import com.erp.config.AccountGroup;
import com.erp.config.ConfigService;
import com.erp.masterdata.TaxRepository;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class AccountService {

    private static final List<String> RECONCILEABLE_TYPES = List.of(
            "Receivable", "Payable", "Bank and Cash", "Credit Card"
    );

    private final AccountRepository repository;
    private final JournalEntryLineRepository lineRepository;
    private final TaxRepository taxRepository;
    private final ConfigService configService;

    public AccountService(AccountRepository repository,
                          JournalEntryLineRepository lineRepository,
                          TaxRepository taxRepository,
                          ConfigService configService) {
        this.repository = repository;
        this.lineRepository = lineRepository;
        this.taxRepository = taxRepository;
        this.configService = configService;
    }

    @Cacheable(cacheNames = RedisCacheConfig.ACCOUNTS, key = "'all'")
    @Transactional(readOnly = true)
    public List<Account> list() {
        return repository.findAll();
    }

    @Transactional(readOnly = true)
    public List<AccountListDto> listWithBalances() {
        Map<Long, BigDecimal> balances = new HashMap<>();
        for (JournalEntryLine line : lineRepository.findAllWithDetails()) {
            if (!"POSTED".equals(line.getEntry().getState())) continue;
            Long accountId = line.getAccount().getId();
            BigDecimal prev = balances.getOrDefault(accountId, BigDecimal.ZERO);
            balances.put(accountId, prev.add(line.getDebit()).subtract(line.getCredit()));
        }

        Map<Long, String> taxNames = new HashMap<>();
        taxRepository.findAll().forEach(t -> taxNames.put(t.getId(), t.getName()));

        Map<Long, String> groupNames = new HashMap<>();
        configService.listAccountGroups().forEach(g -> groupNames.put(g.getId(), g.getName()));

        return repository.findAll().stream()
                .map(a -> new AccountListDto(
                        a.getId(),
                        a.getCode(),
                        a.getName(),
                        a.getType(),
                        a.isAllowReconciliation(),
                        a.isDeprecated(),
                        a.getDefaultTaxId(),
                        a.getDefaultTaxId() != null ? taxNames.get(a.getDefaultTaxId()) : null,
                        a.getGroupId(),
                        a.getGroupId() != null ? groupNames.get(a.getGroupId()) : null,
                        balances.getOrDefault(a.getId(), BigDecimal.ZERO),
                        lineRepository.countByAccountId(a.getId()) > 0
                ))
                .sorted(Comparator.comparing(AccountListDto::code))
                .toList();
    }

    @CacheEvict(cacheNames = RedisCacheConfig.ACCOUNTS, allEntries = true)
    @Transactional
    public Account create(Account account) {
        account.setId(null);
        applyDefaults(account);
        validate(account);
        return repository.save(account);
    }

    @CacheEvict(cacheNames = RedisCacheConfig.ACCOUNTS, allEntries = true)
    @Transactional
    public Account update(Long id, Account account) {
        Account existing = repository.findById(id)
                .orElseThrow(() -> new NotFoundException("Account not found: " + id));
        existing.setCode(account.getCode());
        existing.setName(account.getName());
        existing.setType(account.getType());
        existing.setAllowReconciliation(account.isAllowReconciliation());
        existing.setDeprecated(account.isDeprecated());
        existing.setDefaultTaxId(account.getDefaultTaxId());
        existing.setGroupId(account.getGroupId() != null ? account.getGroupId() : resolveGroupId(account.getCode()));
        validate(existing);
        return repository.save(existing);
    }

    @CacheEvict(cacheNames = RedisCacheConfig.ACCOUNTS, allEntries = true)
    @Transactional
    public Account setAllowReconciliation(Long id, boolean enabled) {
        Account existing = repository.findById(id)
                .orElseThrow(() -> new NotFoundException("Account not found: " + id));
        existing.setAllowReconciliation(enabled);
        return repository.save(existing);
    }

    @CacheEvict(cacheNames = RedisCacheConfig.ACCOUNTS, allEntries = true)
    @Transactional
    public void delete(Long id) {
        if (!repository.existsById(id)) {
            throw new NotFoundException("Account not found: " + id);
        }
        if (lineRepository.countByAccountId(id) > 0) {
            throw new BadRequestException(
                    "Cannot delete account with transactions. Mark it as Deprecated instead.");
        }
        repository.deleteById(id);
    }

    private void applyDefaults(Account account) {
        if (account.getGroupId() == null) {
            account.setGroupId(resolveGroupId(account.getCode()));
        }
        if (!account.isAllowReconciliation() && RECONCILEABLE_TYPES.contains(account.getType())) {
            account.setAllowReconciliation(true);
        }
    }

    private Long resolveGroupId(String code) {
        if (code == null || code.isBlank()) return null;
        return configService.listAccountGroups().stream()
                .filter(g -> g.getCodeStart() != null && g.getCodeEnd() != null)
                .filter(g -> code.compareTo(g.getCodeStart()) >= 0 && code.compareTo(g.getCodeEnd()) <= 0)
                .map(AccountGroup::getId)
                .findFirst()
                .orElse(null);
    }

    private void validate(Account account) {
        if (account.getDefaultTaxId() != null && !taxRepository.existsById(account.getDefaultTaxId())) {
            throw new BadRequestException("Tax not found: " + account.getDefaultTaxId());
        }
        if (account.getGroupId() != null && configService.listAccountGroups().stream()
                .noneMatch(g -> g.getId().equals(account.getGroupId()))) {
            throw new BadRequestException("Account group not found: " + account.getGroupId());
        }
    }
}
