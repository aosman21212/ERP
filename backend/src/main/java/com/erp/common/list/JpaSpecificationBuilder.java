package com.erp.common.list;

import jakarta.persistence.criteria.*;
import org.springframework.data.jpa.domain.Specification;

import java.util.ArrayList;
import java.util.Collection;
import java.util.List;

public final class JpaSpecificationBuilder {

    private JpaSpecificationBuilder() {}

    public static <T> Specification<T> build(String entityName, ListQueryParams query) {
        return (root, cq, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (query.search() != null && !query.search().isBlank()) {
                String needle = "%" + query.search().toLowerCase() + "%";
                List<Predicate> searchPreds = new ArrayList<>();
                for (String field : EntityFilterRegistry.searchFields(entityName)) {
                    Path<?> path = resolvePath(root, field);
                    if (path.getJavaType() == String.class) {
                        searchPreds.add(cb.like(cb.lower(path.as(String.class)), needle));
                    }
                }
                if (!searchPreds.isEmpty()) {
                    predicates.add(cb.or(searchPreds.toArray(Predicate[]::new)));
                }
            }

            for (FilterRule rule : query.filters()) {
                if (!EntityFilterRegistry.isAllowed(entityName, rule.field())) continue;
                String pathStr = EntityFilterRegistry.resolvePath(entityName, rule.field());
                Path<?> path = resolvePath(root, pathStr);
                Predicate p = rulePredicate(cb, path, rule);
                if (p != null) predicates.add(p);
            }

            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }

    @SuppressWarnings({"unchecked", "rawtypes"})
    private static Predicate rulePredicate(CriteriaBuilder cb, Path<?> path, FilterRule rule) {
        FilterOperator op = rule.operator();
        Object value = rule.value();

        return switch (op) {
            case IS_NULL -> cb.or(cb.isNull(path), cb.equal(path.as(String.class), ""));
            case IS_NOT_NULL -> cb.and(cb.isNotNull(path), cb.notEqual(path.as(String.class), ""));
            case EQ -> {
                if (value instanceof Boolean b) yield cb.equal(path, b);
                if (path.getJavaType().isEnum()) yield cb.equal(path, Enum.valueOf((Class) path.getJavaType(), String.valueOf(value)));
                yield cb.equal(path, coerce(path, value));
            }
            case NEQ -> cb.notEqual(path, coerce(path, value));
            case GT -> cb.greaterThan(path.as(Comparable.class), (Comparable) coerce(path, value));
            case GTE -> cb.greaterThanOrEqualTo(path.as(Comparable.class), (Comparable) coerce(path, value));
            case LT -> cb.lessThan(path.as(Comparable.class), (Comparable) coerce(path, value));
            case LTE -> cb.lessThanOrEqualTo(path.as(Comparable.class), (Comparable) coerce(path, value));
            case LIKE, ILIKE -> {
                String pattern = "%" + String.valueOf(value).toLowerCase() + "%";
                yield cb.like(cb.lower(path.as(String.class)), pattern);
            }
            case IN -> {
                Collection<?> vals = value instanceof Collection<?> c ? c : List.of(String.valueOf(value).split(","));
                CriteriaBuilder.In<Object> in = cb.in(path);
                for (Object v : vals) in.value(coerce(path, v));
                yield in;
            }
        };
    }

    private static Object coerce(Path<?> path, Object value) {
        if (value == null) return null;
        Class<?> type = path.getJavaType();
        if (type == Boolean.class || type == boolean.class) return Boolean.valueOf(String.valueOf(value));
        if (type == Integer.class || type == int.class) return Integer.valueOf(String.valueOf(value));
        if (type == Long.class || type == long.class) return Long.valueOf(String.valueOf(value));
        return String.valueOf(value);
    }

    private static Path<?> resolvePath(Root<?> root, String dotted) {
        String[] parts = dotted.split("\\.");
        Path<?> path = root.get(parts[0]);
        for (int i = 1; i < parts.length; i++) {
            path = path.get(parts[i]);
        }
        return path;
    }
}
