package com.erp.common.list;

import com.erp.masterdata.dto.PartnerDto;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.Collections;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class ListQueryServiceRecordFilterTest {

    private final ListQueryService service = new ListQueryService();

    private static PartnerDto partner(String name, boolean customer, boolean vendor) {
        return new PartnerDto(
                1L,
                name,
                true,
                customer,
                vendor,
                null,
                "a@example.com",
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                BigDecimal.ZERO,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                Collections.emptyList(),
                Collections.emptyList()
        );
    }

    @Test
    void filterDtos_searchMatchesRecordNameAccessor() {
        List<PartnerDto> all = List.of(
                partner("Acme Retail", true, false),
                partner("Initech Supplies", false, true)
        );
        ListQueryParams query = new ListQueryParams("acme", List.of(), null, null, 0, 200);
        ListResult<PartnerDto> result = service.filterDtos(all, query, List.of("name", "email"));
        assertThat(result.items()).extracting(PartnerDto::name).containsExactly("Acme Retail");
    }

    @Test
    void filterDtos_booleanCustomerFilterOnRecord() {
        List<PartnerDto> all = List.of(
                partner("Acme Retail", true, false),
                partner("Initech Supplies", false, true)
        );
        FilterRule rule = new FilterRule("customer", "eq", true);
        ListQueryParams query = new ListQueryParams(null, List.of(rule), null, null, 0, 200);
        ListResult<PartnerDto> result = service.filterDtos(all, query, List.of("name"));
        assertThat(result.items()).hasSize(1);
        assertThat(result.items().get(0).customer()).isTrue();
    }
}
