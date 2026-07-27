package com.erp.common.list;

/**
 * Shared list-query request parameters (bound from query string).
 */
public record ListQueryRequest(
        String search,
        String filter,
        String sort,
        String groupBy,
        Integer page,
        Integer size
) {
    public ListQueryParams toParams(ListQueryParser parser) {
        return parser.parse(
                search,
                filter,
                sort,
                groupBy,
                page == null ? 0 : page,
                size == null ? 200 : size
        );
    }
}
