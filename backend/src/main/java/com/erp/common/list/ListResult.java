package com.erp.common.list;

import java.util.List;

public record ListResult<T>(
        List<T> items,
        long total,
        int page,
        int size
) {
    public static <T> ListResult<T> of(List<T> items, int page, int size) {
        return new ListResult<>(items, items.size(), page, size);
    }

    public static <T> ListResult<T> page(List<T> all, int page, int size) {
        int from = Math.min(page * size, all.size());
        int to = Math.min(from + size, all.size());
        return new ListResult<>(all.subList(from, to), all.size(), page, size);
    }
}
