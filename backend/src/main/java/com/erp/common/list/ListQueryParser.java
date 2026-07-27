package com.erp.common.list;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Component
public class ListQueryParser {

    private final ObjectMapper objectMapper;

    public ListQueryParser(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public ListQueryParams parse(
            String search,
            String filterJson,
            String sort,
            String groupBy,
            int page,
            int size
    ) {
        List<FilterRule> filters = parseFilters(filterJson);
        int safeSize = size <= 0 ? 200 : Math.min(size, 500);
        int safePage = Math.max(page, 0);
        return new ListQueryParams(
                blankToNull(search),
                filters,
                blankToNull(sort),
                blankToNull(groupBy),
                safePage,
                safeSize
        );
    }

    public List<FilterRule> parseFilters(String filterJson) {
        if (filterJson == null || filterJson.isBlank()) return List.of();
        try {
            return objectMapper.readValue(filterJson, new TypeReference<>() {});
        } catch (Exception e) {
            return List.of();
        }
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }

    public ListQueryParams merge(ListQueryParams base, List<FilterRule> extra) {
        if (extra == null || extra.isEmpty()) return base;
        List<FilterRule> merged = new ArrayList<>(base.filters());
        merged.addAll(extra);
        return new ListQueryParams(base.search(), merged, base.sort(), base.groupBy(), base.page(), base.size());
    }
}
