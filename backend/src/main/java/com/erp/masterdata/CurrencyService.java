package com.erp.masterdata;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.List;

@Service
public class CurrencyService {

    private final CurrencyRepository currencyRepository;
    private final ExchangeRateRepository exchangeRateRepository;

    public CurrencyService(CurrencyRepository currencyRepository,
                           ExchangeRateRepository exchangeRateRepository) {
        this.currencyRepository = currencyRepository;
        this.exchangeRateRepository = exchangeRateRepository;
    }

    @Transactional(readOnly = true)
    public List<Currency> list() {
        return currencyRepository.findAll();
    }

    @Transactional(readOnly = true)
    public BigDecimal convert(BigDecimal amount, Long currencyId, LocalDate date) {
        if (amount == null || currencyId == null) return amount;
        return exchangeRateRepository
                .findFirstByCurrencyIdAndRateDateLessThanEqualOrderByRateDateDesc(currencyId, date != null ? date : LocalDate.now())
                .map(r -> amount.multiply(r.getRate()).setScale(2, RoundingMode.HALF_UP))
                .orElse(amount);
    }

    @Transactional
    public ExchangeRate saveRate(ExchangeRate rate) {
        rate.setCurrency(currencyRepository.findById(rate.getCurrency().getId())
                .orElseThrow(() -> new com.erp.common.NotFoundException("Currency not found")));
        return exchangeRateRepository.save(rate);
    }

    @Transactional(readOnly = true)
    public List<ExchangeRate> listRates() {
        return exchangeRateRepository.findAll();
    }
}
