package com.contractscan.service.search;

import com.contractscan.common.dto.SearchResult;

import java.util.List;

/** Unified search across contracts, clauses, and annotations. */
public interface SearchService {

    /**
     * Searches contracts (file_name), clauses (clause_text),
     * and annotations (content) matching the query within the workspace.
     *
     * @param workspaceId the workspace to scope the search
     * @param query the search term (LIKE %query%)
     * @param type optional filter: "contract", "clause", "annotation", or null/blank for all
     * @param page 1-based page number
     * @param pageSize number of results per page
     */
    List<SearchResult> search(String workspaceId, String query, String type, int page, int pageSize);

    /** Returns total count of matching results. */
    long count(String workspaceId, String query, String type);
}
