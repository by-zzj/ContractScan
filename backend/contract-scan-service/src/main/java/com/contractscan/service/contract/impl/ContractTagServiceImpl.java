package com.contractscan.service.contract.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.contractscan.common.dto.ContractTagResponse;
import com.contractscan.common.enums.WorkspaceRole;
import com.contractscan.common.exception.BusinessExceptions;
import com.contractscan.domain.entity.Contract;
import com.contractscan.domain.entity.ContractTag;
import com.contractscan.domain.mapper.ContractMapper;
import com.contractscan.domain.mapper.ContractTagMapper;
import com.contractscan.service.contract.ContractTagService;
import com.contractscan.service.workspace.WorkspaceAuthService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

@Service
public class ContractTagServiceImpl implements ContractTagService {

    private static final Logger log = LoggerFactory.getLogger(ContractTagServiceImpl.class);

    private final ContractTagMapper contractTagMapper;
    private final ContractMapper contractMapper;
    private final WorkspaceAuthService workspaceAuthService;

    public ContractTagServiceImpl(ContractTagMapper contractTagMapper,
                                   ContractMapper contractMapper,
                                   WorkspaceAuthService workspaceAuthService) {
        this.contractTagMapper = contractTagMapper;
        this.contractMapper = contractMapper;
        this.workspaceAuthService = workspaceAuthService;
    }

    @Override
    public List<ContractTagResponse> listTags(String workspaceId) {
        List<ContractTag> tags = contractTagMapper.selectList(
                new LambdaQueryWrapper<ContractTag>()
                        .eq(ContractTag::getWorkspaceId, workspaceId)
                        .orderByDesc(ContractTag::getUsageCount));

        return tags.stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    @Transactional
    public ContractTagResponse createTag(String userId, String workspaceId, String name, String color) {
        workspaceAuthService.requireWorkspaceMembership(userId, workspaceId, WorkspaceRole.MEMBER);

        if (name == null || name.isBlank()) {
            throw BusinessExceptions.validationError(
                    List.of(new com.contractscan.common.exception.AppException.ErrorDetail(
                            "name", "标签名称不能为空", "REQUIRED")));
        }
        if (name.length() > 64) {
            throw BusinessExceptions.validationError(
                    List.of(new com.contractscan.common.exception.AppException.ErrorDetail(
                            "name", "标签名称不能超过64个字符", "TOO_LONG")));
        }

        Long count = contractTagMapper.selectCount(
                new LambdaQueryWrapper<ContractTag>()
                        .eq(ContractTag::getWorkspaceId, workspaceId)
                        .eq(ContractTag::getName, name.trim()));
        if (count != null && count > 0) {
            throw BusinessExceptions.conflict("标签 \"" + name + "\" 已存在");
        }

        ContractTag tag = new ContractTag();
        tag.setWorkspaceId(workspaceId);
        tag.setName(name.trim());
        tag.setColor(color != null && !color.isBlank() ? color : "#3B82F6");
        tag.setUsageCount(0);
        contractTagMapper.insert(tag);

        return toResponse(tag);
    }

    @Override
    @Transactional
    public void deleteTag(String workspaceId, String tagId) {
        ContractTag tag = contractTagMapper.selectById(tagId);
        if (tag == null || !tag.getWorkspaceId().equals(workspaceId)) {
            throw BusinessExceptions.notFound("标签");
        }

        removeTagFromAllContracts(workspaceId, tagId);
        contractTagMapper.deleteById(tagId);
    }

    @Override
    @Transactional
    public void updateContractTags(String userId, String workspaceId, String contractId, List<String> tagIds) {
        workspaceAuthService.requireWorkspaceMembership(userId, workspaceId, WorkspaceRole.MEMBER);

        Contract contract = contractMapper.selectById(contractId);
        if (contract == null || !contract.getWorkspaceId().equals(workspaceId)) {
            throw BusinessExceptions.notFound("合同");
        }

        // Validate all tag IDs belong to this workspace
        if (tagIds != null && !tagIds.isEmpty()) {
            for (String tagId : tagIds) {
                ContractTag tag = contractTagMapper.selectById(tagId);
                if (tag == null || !tag.getWorkspaceId().equals(workspaceId)) {
                    throw BusinessExceptions.notFound("标签");
                }
            }
        }

        // Set tags on the contract
        contract.setTags(tagIds != null ? new ArrayList<>(tagIds) : Collections.emptyList());
        contractMapper.updateById(contract);

        // Recalculate usage counts for all tags in the workspace
        recalculateTagUsage(workspaceId);

        log.info("Updated tags for contract {}: tagIds={}", contractId, tagIds);
    }

    // ======================== Private helpers ========================

    private void removeTagFromAllContracts(String workspaceId, String tagId) {
        List<Contract> contracts = contractMapper.selectList(
                new LambdaQueryWrapper<Contract>()
                        .eq(Contract::getWorkspaceId, workspaceId));

        for (Contract contract : contracts) {
            List<String> currentTags = contract.getTags();
            if (currentTags != null && currentTags.contains(tagId)) {
                List<String> updated = new ArrayList<>(currentTags);
                updated.remove(tagId);
                contract.setTags(updated);
                contractMapper.updateById(contract);
            }
        }
    }

    private void recalculateTagUsage(String workspaceId) {
        List<ContractTag> allTags = contractTagMapper.selectList(
                new LambdaQueryWrapper<ContractTag>()
                        .eq(ContractTag::getWorkspaceId, workspaceId));

        List<Contract> contracts = contractMapper.selectList(
                new LambdaQueryWrapper<Contract>()
                        .eq(Contract::getWorkspaceId, workspaceId));

        for (ContractTag tag : allTags) {
            int count = 0;
            for (Contract contract : contracts) {
                List<String> tags = contract.getTags();
                if (tags != null && tags.contains(tag.getId())) {
                    count++;
                }
            }
            if (!Integer.valueOf(count).equals(tag.getUsageCount())) {
                tag.setUsageCount(count);
                contractTagMapper.updateById(tag);
            }
        }
    }

    private ContractTagResponse toResponse(ContractTag tag) {
        return new ContractTagResponse(
                tag.getId(),
                tag.getName(),
                tag.getColor(),
                tag.getUsageCount() != null ? tag.getUsageCount() : 0
        );
    }
}
