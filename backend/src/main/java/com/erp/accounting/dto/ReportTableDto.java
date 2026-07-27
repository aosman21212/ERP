package com.erp.accounting.dto;

import java.util.List;

/** Flat table used by Excel/PDF export for any report. */
public record ReportTableDto(
        String title,
        List<String> columns,
        List<List<String>> rows
) {}
