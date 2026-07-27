package com.erp.common.list;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.function.Function;

@Service
public class ListQueryService {

    /** Used only to name the shared {@code id} sort property via a method reference. */
    private interface Identifiable {
        Long getId();
    }

    public <E, D> ListResult<D> query(
            String entityName,
            JpaSpecificationExecutor<E> repository,
            ListQueryParams query,
            Function<E, D> mapper
    ) {
        Specification<E> spec = JpaSpecificationBuilder.build(entityName, query);
        Sort sort = Sort.by(Sort.Direction.DESC, Identifiable::getId);
        if (query.sort() != null && !query.sort().isBlank()) {
            String[] parts = query.sort().split(",");
            String property = parts[0].trim();
            Sort.Direction direction = parts.length > 1 && "asc".equalsIgnoreCase(parts[1].trim())
                    ? Sort.Direction.ASC
                    : Sort.Direction.DESC;
            // Dynamic client-provided property names cannot use method references.
            sort = Sort.by(direction, property);
        }
        var pageable = PageRequest.of(query.page(), query.size(), sort);
        var page = repository.findAll(spec, pageable);
        List<D> items = page.getContent().stream().map(mapper).toList();
        return new ListResult<>(items, page.getTotalElements(), query.page(), query.size());
    }

    /** In-memory filter for DTO lists when entity specs are not wired yet. */
    public <T> ListResult<T> filterDtos(List<T> all, ListQueryParams query, List<String> searchFields) {
        List<T> filtered = all;
        if (query.search() != null && !query.search().isBlank()) {
            String needle = query.search().toLowerCase();
            filtered = filtered.stream().filter(row -> matchesSearch(row, needle, searchFields)).toList();
        }
        for (FilterRule rule : query.filters()) {
            filtered = filtered.stream().filter(row -> matchesRule(row, rule)).toList();
        }
        return ListResult.page(filtered, query.page(), query.size());
    }

    private static boolean matchesSearch(Object row, String needle, List<String> fields) {
        for (String f : fields) {
            Object val = readField(row, f);
            if (val != null && String.valueOf(val).toLowerCase().contains(needle)) return true;
        }
        return false;
    }

    private static boolean matchesRule(Object row, FilterRule rule) {
        Object raw = readField(row, rule.field());
        String str = raw == null ? "" : String.valueOf(raw).toLowerCase();
        FilterOperator op = rule.operator();
        Object value = rule.value();

        return switch (op) {
            case IS_NULL -> raw == null || str.isEmpty();
            case IS_NOT_NULL -> raw != null && !str.isEmpty();
            case EQ -> str.equals(String.valueOf(value).toLowerCase()) ||
                    (raw instanceof Boolean b && Boolean.parseBoolean(String.valueOf(value)) == b);
            case NEQ -> !str.equals(String.valueOf(value).toLowerCase());
            case ILIKE, LIKE -> str.contains(String.valueOf(value).toLowerCase());
            case IN -> {
                List<String> vals = value instanceof List<?> l
                        ? l.stream().map(String::valueOf).map(String::toLowerCase).toList()
                        : List.of(String.valueOf(value).toLowerCase());
                yield vals.contains(str);
            }
            default -> true;
        };
    }

    private static Object readField(Object row, String field) {
        try {
            String[] parts = field.split("\\.");
            Object cur = row;
            for (String p : parts) {
                if (cur == null) return null;
                cur = invokeAccessor(cur, p);
            }
            return cur;
        } catch (Exception e) {
            return null;
        }
    }

    /** Supports JavaBean getX/isX and record-style x() accessors. */
    private static Object invokeAccessor(Object target, String property) throws Exception {
        String capitalized = Character.toUpperCase(property.charAt(0)) + property.substring(1);
        Class<?> type = target.getClass();
        try {
            return type.getMethod("get" + capitalized).invoke(target);
        } catch (NoSuchMethodException ignored) {
            /* try next */
        }
        try {
            return type.getMethod("is" + capitalized).invoke(target);
        } catch (NoSuchMethodException ignored) {
            /* try next */
        }
        return type.getMethod(property).invoke(target);
    }
}
