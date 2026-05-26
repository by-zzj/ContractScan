package com.contractscan.web.controller;

import com.contractscan.common.dto.ApiResponse;
import com.contractscan.common.dto.SearchResult;
import com.contractscan.common.enums.WorkspaceRole;
import com.contractscan.service.search.SearchService;
import com.contractscan.web.security.RequireWorkspaceRole;
import com.contractscan.web.security.WorkspaceId;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/workspaces/{workspaceId}")
public class SearchController {

    private final SearchService searchService;

    public SearchController(SearchService searchService) {
        this.searchService = searchService;
    }

    @GetMapping("/search")
    @RequireWorkspaceRole(WorkspaceRole.VIEWER)
    public ResponseEntity<ApiResponse<List<SearchResult>>> search(
            @PathVariable @WorkspaceId String workspaceId,
            @RequestParam(defaultValue = "") String q,
            @RequestParam(required = false) String type,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int pageSize) {
        List<SearchResult> results = searchService.search(workspaceId, q, type, page, pageSize);
        long total = searchService.count(workspaceId, q, type);
        return ResponseEntity.ok(ApiResponse.collection(results, total, page, pageSize));
    }
}
