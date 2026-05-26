package com.contractscan.service.clause;

import com.contractscan.common.dto.ClauseLibraryRequest;
import com.contractscan.common.dto.ClauseLibraryResponse;
import com.contractscan.common.dto.ClauseMatchResponse;
import com.contractscan.common.dto.TemplateRequest;
import com.contractscan.common.dto.TemplateResponse;

import java.util.List;

public interface ClauseLibraryService {

    List<ClauseLibraryResponse> searchLibrary(String workspaceId, String query, String category);

    ClauseLibraryResponse saveClause(String userId, String workspaceId, ClauseLibraryRequest req);

    void deleteClause(String id);

    List<ClauseMatchResponse> findMatchingClauses(String workspaceId, String text);

    TemplateResponse createTemplate(String userId, String workspaceId, TemplateRequest req);

    List<TemplateResponse> listTemplates(String workspaceId);

    String generateDraftFromTemplate(String userId, String templateId);
}
