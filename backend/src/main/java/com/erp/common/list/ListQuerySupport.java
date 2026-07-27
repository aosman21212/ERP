package com.erp.common.list;

public final class ListQuerySupport {

    private ListQuerySupport() {}

    public static boolean hasQuery(ListQueryParams query) {
        return query.search() != null
                || (query.filters() != null && !query.filters().isEmpty())
                || query.groupBy() != null;
    }
}
