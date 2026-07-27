package com.erp.common.list;

public enum FilterOperator {
    EQ, NEQ, GT, GTE, LT, LTE, LIKE, ILIKE, IN, IS_NULL, IS_NOT_NULL;

    public static FilterOperator from(String op) {
        if (op == null) return EQ;
        return switch (op.toLowerCase()) {
            case "eq" -> EQ;
            case "neq" -> NEQ;
            case "gt" -> GT;
            case "gte" -> GTE;
            case "lt" -> LT;
            case "lte" -> LTE;
            case "like" -> LIKE;
            case "ilike", "contains" -> ILIKE;
            case "in" -> IN;
            case "is_null" -> IS_NULL;
            case "is_not_null" -> IS_NOT_NULL;
            default -> EQ;
        };
    }
}
