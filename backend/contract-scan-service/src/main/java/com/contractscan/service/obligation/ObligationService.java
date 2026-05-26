package com.contractscan.service.obligation;

import com.contractscan.common.dto.ObligationRequest;
import com.contractscan.common.dto.ObligationResponse;
import com.contractscan.common.dto.ObligationStats;

import java.util.List;

public interface ObligationService {

    List<ObligationResponse> getContractObligations(String contractId);

    ObligationResponse createObligation(String userId, ObligationRequest req);

    ObligationResponse getObligation(String id);

    ObligationResponse updateStatus(String id, String status);

    void deleteObligation(String id, String userId);

    ObligationStats getStats(String workspaceId);

    List<ObligationResponse> getUpcomingDue(int days);
}
