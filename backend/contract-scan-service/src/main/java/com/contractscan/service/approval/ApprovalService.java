package com.contractscan.service.approval;

import com.contractscan.common.dto.ApprovalProcessResponse;
import com.contractscan.common.dto.ApproveStepRequest;
import com.contractscan.common.dto.CreateApprovalRequest;

import java.util.List;

public interface ApprovalService {

    ApprovalProcessResponse createProcess(String userId, CreateApprovalRequest req);

    List<ApprovalProcessResponse> listProcesses(String workspaceId, String contractId);

    ApprovalProcessResponse getProcess(String processId);

    void approveStep(String userId, String stepId, ApproveStepRequest req);

    void cancelProcess(String userId, String processId);
}
