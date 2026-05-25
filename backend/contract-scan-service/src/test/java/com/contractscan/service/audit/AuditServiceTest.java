package com.contractscan.service.audit;

import com.contractscan.domain.entity.AuditLog;
import com.contractscan.domain.mapper.AuditLogMapper;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
@DisplayName("AuditService")
class AuditServiceTest {

    @Mock
    AuditLogMapper auditLogMapper;

    @InjectMocks
    AuditService auditService;

    private static final String WORKSPACE_ID = "ws-001";
    private static final String USER_ID = "user-001";
    private static final String ACTION = "CONTRACT_UPLOAD";
    private static final String RESOURCE = "contract";
    private static final String DETAILS = "{\"fileName\":\"test.pdf\"}";

    @Test
    @DisplayName("inserts audit log with correct fields")
    void shouldInsertAuditLogWithCorrectFields() {
        auditService.log(WORKSPACE_ID, USER_ID, ACTION, RESOURCE, DETAILS);

        ArgumentCaptor<AuditLog> captor = ArgumentCaptor.forClass(AuditLog.class);
        verify(auditLogMapper).insert(captor.capture());

        AuditLog log = captor.getValue();
        assertThat(log.getWorkspaceId()).isEqualTo(WORKSPACE_ID);
        assertThat(log.getActorId()).isEqualTo(USER_ID);
        assertThat(log.getAction()).isEqualTo(ACTION);
        assertThat(log.getResourceType()).isEqualTo(RESOURCE);
        assertThat(log.getResourceId()).isEqualTo("");
        assertThat(log.getMetadata()).isEqualTo(DETAILS);
        assertThat(log.getCreatedAt()).isNotNull();
    }
}
