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
        log(workspaceId, userId, action, resource, "", details, null, null);
    }

    public void log(String workspaceId, String userId, String action, String resource,
                    String resourceId, String details) {
        log(workspaceId, userId, action, resource, resourceId, details, null, null);
    }

    public void log(String workspaceId, String userId, String action, String resource,
                    String resourceId, String details, String ipAddress, String changesJson) {
        AuditLog log = new AuditLog();
        log.setWorkspaceId(workspaceId);
        log.setActorId(userId);
        log.setAction(action);
        log.setResourceType(resource);
        log.setResourceId(resourceId != null ? resourceId : "");
        log.setMetadata(details);
        log.setIpAddress(ipAddress);
        log.setChangesJson(changesJson);
        log.setCreatedAt(LocalDateTime.now());
        auditLogMapper.insert(log);
    }
}
