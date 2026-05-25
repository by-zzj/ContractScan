package com.contractscan.service.audit;

import com.contractscan.domain.entity.AuditLog;
import com.contractscan.domain.mapper.AuditLogMapper;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
public class AuditService {

    private final AuditLogMapper auditLogMapper;

    public AuditService(AuditLogMapper auditLogMapper) {
        this.auditLogMapper = auditLogMapper;
    }

    public void log(String workspaceId, String userId, String action, String resource, String details) {
        AuditLog log = new AuditLog();
        log.setWorkspaceId(workspaceId);
        log.setUserId(userId);
        log.setAction(action);
        log.setResource(resource);
        log.setDetails(details);
        log.setIpAddress("");
        log.setCreatedAt(LocalDateTime.now());
        auditLogMapper.insert(log);
    }
}
