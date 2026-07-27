package com.erp.accounting.dto;

import java.time.Instant;

public record AuditTrailLineDto(
        Long id,
        Instant createdAt,
        String username,
        String entityType,
        String entityId,
        String action,
        String detail
) {}
