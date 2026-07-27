package com.erp.audit;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class AuditService {

    private final AuditEventRepository repository;

    public AuditService(AuditEventRepository repository) {
        this.repository = repository;
    }

    @Transactional
    public void log(String entityType, String entityId, String action, String detail) {
        AuditEvent e = new AuditEvent();
        e.setUsername(currentUsername());
        e.setEntityType(entityType);
        e.setEntityId(entityId);
        e.setAction(action);
        e.setDetail(detail);
        repository.save(e);
    }

    @Transactional(readOnly = true)
    public List<AuditEvent> recent() {
        return repository.findTop100ByOrderByCreatedAtDesc();
    }

    private static String currentUsername() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) return "system";
        return auth.getName();
    }
}
