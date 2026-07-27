package com.erp.common.list;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public record FilterRule(String field, String op, Object value) {
    public FilterOperator operator() {
        return FilterOperator.from(op);
    }
}
