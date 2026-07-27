package com.erp.common.list;

import java.util.List;

public record ListQueryParams(
        String search,
        List<FilterRule> filters,
        String sort,
        String groupBy,
        int page,
        int size
) {
    public static ListQueryParams defaults() {
        return new ListQueryParams(null, List.of(), null, null, 0, 200);
    }
}
