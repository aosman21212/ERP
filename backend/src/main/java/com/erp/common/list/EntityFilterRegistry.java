package com.erp.common.list;

import java.util.*;

public final class EntityFilterRegistry {

    private static final Map<String, Map<String, String>> FIELD_PATHS = new HashMap<>();
    private static final Map<String, List<String>> SEARCH_FIELDS = new HashMap<>();

    static {
        register("SaleOrder", Map.of(
                "name", "name",
                "state", "state",
                "partnerName", "partner.name",
                "orderDate", "orderDate",
                "salesperson", "salesperson"
        ), List.of("name", "state", "partner.name", "salesperson"));
        register("PurchaseOrder", Map.of(
                "name", "name",
                "state", "state",
                "partnerName", "partner.name",
                "orderDate", "orderDate"
        ), List.of("name", "state", "partner.name"));
        register("CustomerInvoice", Map.of(
                "name", "name",
                "state", "state",
                "partnerName", "partner.name",
                "invoiceDate", "invoiceDate",
                "documentType", "documentType"
        ), List.of("name", "state", "partner.name"));
        register("VendorBill", Map.of(
                "name", "name",
                "state", "state",
                "partnerName", "partner.name",
                "billDate", "billDate",
                "documentType", "documentType"
        ), List.of("name", "state", "partner.name"));
        register("Partner", Map.of(
                "name", "name",
                "email", "email",
                "city", "city",
                "country", "country",
                "customer", "customer",
                "vendor", "vendor",
                "vat", "vat"
        ), List.of("name", "email", "phone", "city", "vat", "country"));
        register("Product", Map.of(
                "name", "name",
                "sku", "sku",
                "storable", "storable",
                "type", "type",
                "categoryName", "category.name"
        ), List.of("name", "sku"));
        register("JournalEntry", Map.of(
                "name", "name",
                "state", "state",
                "journalName", "journal.name",
                "entryDate", "entryDate",
                "ref", "ref"
        ), List.of("name", "ref", "journal.name"));
        register("Payment", Map.of(
                "name", "name",
                "state", "state",
                "partnerName", "partner.name",
                "journalName", "journal.name",
                "paymentType", "paymentType",
                "memo", "memo"
        ), List.of("name", "memo", "partner.name", "journal.name"));
    }

    private EntityFilterRegistry() {}

    private static void register(String entity, Map<String, String> paths, List<String> searchFields) {
        FIELD_PATHS.put(entity, paths);
        SEARCH_FIELDS.put(entity, searchFields);
    }

    public static String resolvePath(String entity, String field) {
        Map<String, String> paths = FIELD_PATHS.get(entity);
        if (paths == null) return field;
        return paths.getOrDefault(field, field);
    }

    public static boolean isAllowed(String entity, String field) {
        Map<String, String> paths = FIELD_PATHS.get(entity);
        if (paths == null) return field.matches("[a-zA-Z][a-zA-Z0-9_.]*");
        return paths.containsKey(field) || paths.containsValue(field);
    }

    public static List<String> searchFields(String entity) {
        return SEARCH_FIELDS.getOrDefault(entity, List.of("name"));
    }
}
