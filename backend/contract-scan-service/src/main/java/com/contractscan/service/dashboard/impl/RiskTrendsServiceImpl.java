package com.contractscan.service.dashboard.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.contractscan.common.dto.CategoryDistribution;
import com.contractscan.common.dto.RiskScoreTrendPoint;
import com.contractscan.common.dto.RiskTrendPoint;
import com.contractscan.domain.entity.Contract;
import com.contractscan.domain.entity.ContractClause;
import com.contractscan.domain.mapper.ContractClauseMapper;
import com.contractscan.domain.mapper.ContractMapper;
import com.contractscan.service.dashboard.RiskTrendsService;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class RiskTrendsServiceImpl implements RiskTrendsService {

    private final ContractMapper contractMapper;
    private final ContractClauseMapper clauseMapper;

    public RiskTrendsServiceImpl(ContractMapper contractMapper,
                                  ContractClauseMapper clauseMapper) {
        this.contractMapper = contractMapper;
        this.clauseMapper = clauseMapper;
    }

    @Override
    public List<RiskTrendPoint> getRiskTrends(String workspaceId, int months) {
        LocalDateTime startDate = LocalDateTime.now().minusMonths(months);

        List<Contract> contracts = contractMapper.selectList(
                new LambdaQueryWrapper<Contract>()
                        .eq(Contract::getWorkspaceId, workspaceId)
                        .ge(Contract::getCreatedAt, startDate)
                        .orderByAsc(Contract::getCreatedAt));

        // Group contracts by year-month
        Map<String, List<Contract>> byMonth = contracts.stream()
                .collect(Collectors.groupingBy(
                        c -> c.getCreatedAt().getYear() + "-"
                                + String.format("%02d", c.getCreatedAt().getMonthValue()),
                        LinkedHashMap::new,
                        Collectors.toList()));

        // Generate all months in range for zero-fill
        List<String> allMonths = new ArrayList<>();
        YearMonth current = YearMonth.from(startDate);
        YearMonth end = YearMonth.now();
        while (!current.isAfter(end)) {
            allMonths.add(current.getYear() + "-" + String.format("%02d", current.getMonthValue()));
            current = current.plusMonths(1);
        }

        List<RiskTrendPoint> result = new ArrayList<>();
        for (String month : allMonths) {
            List<Contract> monthContracts = byMonth.getOrDefault(month, List.of());
            int high = monthContracts.stream()
                    .mapToInt(c -> c.getHighRiskCount() != null ? c.getHighRiskCount() : 0)
                    .sum();
            int medium = monthContracts.stream()
                    .mapToInt(c -> c.getMediumRiskCount() != null ? c.getMediumRiskCount() : 0)
                    .sum();
            int low = monthContracts.stream()
                    .mapToInt(c -> c.getLowRiskCount() != null ? c.getLowRiskCount() : 0)
                    .sum();

            int info = 0;
            if (!monthContracts.isEmpty()) {
                List<String> monthContractIds = monthContracts.stream()
                        .map(Contract::getId)
                        .toList();
                Long infoCount = clauseMapper.selectCount(
                        new LambdaQueryWrapper<ContractClause>()
                                .in(ContractClause::getContractId, monthContractIds)
                                .eq(ContractClause::getRiskLevel, "info"));
                info = infoCount != null ? infoCount.intValue() : 0;
            }

            result.add(new RiskTrendPoint(month, high, medium, low, info));
        }

        return result;
    }

    @Override
    public List<CategoryDistribution> getCategoryDistribution(String workspaceId) {
        List<String> contractIds = contractMapper.selectList(
                        new LambdaQueryWrapper<Contract>()
                                .select(Contract::getId)
                                .eq(Contract::getWorkspaceId, workspaceId))
                .stream()
                .map(Contract::getId)
                .toList();

        if (contractIds.isEmpty()) {
            return List.of();
        }

        List<ContractClause> clauses = clauseMapper.selectList(
                new LambdaQueryWrapper<ContractClause>()
                        .select(ContractClause::getCategory)
                        .in(ContractClause::getContractId, contractIds));

        return clauses.stream()
                .collect(Collectors.groupingBy(
                        ContractClause::getCategory,
                        Collectors.counting()))
                .entrySet().stream()
                .map(e -> new CategoryDistribution(e.getKey(), e.getValue()))
                .sorted(Comparator.comparing(CategoryDistribution::count).reversed())
                .toList();
    }

    @Override
    public List<RiskScoreTrendPoint> getRiskScoreTrend(String workspaceId, int months) {
        LocalDateTime startDate = LocalDateTime.now().minusMonths(months);

        List<Contract> contracts = contractMapper.selectList(
                new LambdaQueryWrapper<Contract>()
                        .eq(Contract::getWorkspaceId, workspaceId)
                        .ge(Contract::getCreatedAt, startDate)
                        .isNotNull(Contract::getOverallRiskScore));

        Map<String, Double> avgByMonth = contracts.stream()
                .collect(Collectors.groupingBy(
                        c -> c.getCreatedAt().getYear() + "-"
                                + String.format("%02d", c.getCreatedAt().getMonthValue()),
                        LinkedHashMap::new,
                        Collectors.averagingDouble(c ->
                                c.getOverallRiskScore() != null
                                        ? c.getOverallRiskScore().doubleValue()
                                        : 0.0)));

        // Generate all months for zero-fill
        List<String> allMonths = new ArrayList<>();
        YearMonth current = YearMonth.from(startDate);
        YearMonth end = YearMonth.now();
        while (!current.isAfter(end)) {
            allMonths.add(current.getYear() + "-" + String.format("%02d", current.getMonthValue()));
            current = current.plusMonths(1);
        }

        return allMonths.stream()
                .map(month -> {
                    double avg = avgByMonth.getOrDefault(month, 0.0);
                    return new RiskScoreTrendPoint(month,
                            Math.round(avg * 100.0) / 100.0);
                })
                .toList();
    }
}
