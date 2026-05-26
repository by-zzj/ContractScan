package com.contractscan.domain.repository;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.core.toolkit.StringUtils;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.contractscan.domain.entity.Contract;
import com.contractscan.domain.mapper.ContractMapper;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public class ContractRepository {

    private final ContractMapper contractMapper;

    public ContractRepository(ContractMapper contractMapper) {
        this.contractMapper = contractMapper;
    }

    public IPage<Contract> findContractsWithFilters(
            String workspaceId,
            String status,
            String search,
            String sortBy,
            String sortOrder,
            int page,
            int pageSize) {

        LambdaQueryWrapper<Contract> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(Contract::getWorkspaceId, workspaceId);

        if (StringUtils.isNotBlank(status)) {
            wrapper.eq(Contract::getStatus, status);
        }

        if (StringUtils.isNotBlank(search)) {
            wrapper.like(Contract::getFileName, search);
        }

        // 排序
        if (StringUtils.isNotBlank(sortBy)) {
            boolean isAsc = "asc".equalsIgnoreCase(sortOrder);
            switch (sortBy) {
                case "createdAt":
                    wrapper.orderBy(true, isAsc, Contract::getCreatedAt);
                    break;
                case "updatedAt":
                    wrapper.orderBy(true, isAsc, Contract::getUpdatedAt);
                    break;
                case "fileName":
                    wrapper.orderBy(true, isAsc, Contract::getFileName);
                    break;
                case "overallRiskScore":
                    wrapper.orderBy(true, isAsc, Contract::getOverallRiskScore);
                    break;
                case "status":
                    wrapper.orderBy(true, isAsc, Contract::getStatus);
                    break;
                default:
                    wrapper.orderByDesc(Contract::getCreatedAt);
                    break;
            }
        } else {
            wrapper.orderByDesc(Contract::getCreatedAt);
        }

        return contractMapper.selectPage(new Page<>(page, pageSize), wrapper);
    }

    public long countByWorkspaceAndStatus(String workspaceId, String status) {
        LambdaQueryWrapper<Contract> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(Contract::getWorkspaceId, workspaceId);
        if (StringUtils.isNotBlank(status)) {
            wrapper.eq(Contract::getStatus, status);
        }
        return contractMapper.selectCount(wrapper);
    }

    public long countContractsWithFilters(String workspaceId, String status, String search) {
        LambdaQueryWrapper<Contract> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(Contract::getWorkspaceId, workspaceId);
        if (StringUtils.isNotBlank(status)) {
            wrapper.eq(Contract::getStatus, status);
        }
        if (StringUtils.isNotBlank(search)) {
            wrapper.like(Contract::getFileName, search);
        }
        return contractMapper.selectCount(wrapper);
    }

    public long countHighRiskClauses(String workspaceId) {
        // 高风险条款数量通过合同累计
        LambdaQueryWrapper<Contract> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(Contract::getWorkspaceId, workspaceId);
        List<Contract> contracts = contractMapper.selectList(wrapper);
        return contracts.stream().mapToInt(Contract::getHighRiskCount).sum();
    }

    public List<Contract> findRecentContracts(String workspaceId, int limit) {
        LambdaQueryWrapper<Contract> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(Contract::getWorkspaceId, workspaceId);
        wrapper.orderByDesc(Contract::getCreatedAt);
        wrapper.last("LIMIT " + limit);
        return contractMapper.selectList(wrapper);
    }
}
