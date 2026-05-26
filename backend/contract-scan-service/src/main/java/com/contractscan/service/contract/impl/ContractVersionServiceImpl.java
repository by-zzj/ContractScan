package com.contractscan.service.contract.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.contractscan.common.dto.ContractVersionDto;
import com.contractscan.common.dto.VersionDiffResponse;
import com.contractscan.common.dto.VersionDiffResponse.ClauseDiff;
import com.contractscan.common.dto.VersionDiffResponse.VersionInfo;
import com.contractscan.common.exception.BusinessExceptions;
import com.contractscan.domain.entity.Contract;
import com.contractscan.domain.entity.ContractClause;
import com.contractscan.domain.mapper.ContractClauseMapper;
import com.contractscan.domain.mapper.ContractMapper;
import com.contractscan.service.contract.ContractVersionService;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class ContractVersionServiceImpl implements ContractVersionService {

    private final ContractMapper contractMapper;
    private final ContractClauseMapper contractClauseMapper;

    public ContractVersionServiceImpl(ContractMapper contractMapper,
                                       ContractClauseMapper contractClauseMapper) {
        this.contractMapper = contractMapper;
        this.contractClauseMapper = contractClauseMapper;
    }

    @Override
    public List<ContractVersionDto> getVersionHistory(String userId, String contractId) {
        String rootId = resolveRootContractId(contractId);

        LambdaQueryWrapper<Contract> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(Contract::getId, rootId)
                .or()
                .eq(Contract::getParentContractId, rootId);
        wrapper.orderByAsc(Contract::getVersion);

        List<Contract> versions = contractMapper.selectList(wrapper);

        return versions.stream()
                .map(c -> new ContractVersionDto(
                        c.getId(),
                        c.getVersion() != null ? c.getVersion() : 1,
                        c.getFileName(),
                        c.getVersionNote(),
                        c.getChangeSummary(),
                        c.getCreatedAt()))
                .toList();
    }

    @Override
    public VersionDiffResponse compareVersions(String userId, String contractId, int v1, int v2) {
        String rootId = resolveRootContractId(contractId);

        Contract version1Contract = findContractByVersion(rootId, v1);
        Contract version2Contract = findContractByVersion(rootId, v2);

        List<ContractClause> clauses1 = findClausesByContractId(version1Contract.getId());
        List<ContractClause> clauses2 = findClausesByContractId(version2Contract.getId());

        List<ClauseDiff> diffs = computeDiffs(clauses1, clauses2);

        return new VersionDiffResponse(
                rootId,
                new VersionInfo(
                        version1Contract.getVersion() != null ? version1Contract.getVersion() : v1,
                        version1Contract.getFileName(),
                        version1Contract.getCreatedAt()),
                new VersionInfo(
                        version2Contract.getVersion() != null ? version2Contract.getVersion() : v2,
                        version2Contract.getFileName(),
                        version2Contract.getCreatedAt()),
                diffs);
    }

    private String resolveRootContractId(String contractId) {
        Contract contract = contractMapper.selectById(contractId);
        if (contract == null) {
            throw BusinessExceptions.notFound("合同");
        }
        return contract.getParentContractId() != null
                ? contract.getParentContractId()
                : contract.getId();
    }

    private Contract findContractByVersion(String rootId, int version) {
        LambdaQueryWrapper<Contract> wrapper = new LambdaQueryWrapper<>();
        wrapper.and(w -> w.eq(Contract::getId, rootId).or().eq(Contract::getParentContractId, rootId))
                .eq(Contract::getVersion, version);
        wrapper.last("LIMIT 1");

        Contract contract = contractMapper.selectOne(wrapper);
        if (contract == null) {
            throw BusinessExceptions.notFound("合同版本 v" + version);
        }
        return contract;
    }

    private List<ContractClause> findClausesByContractId(String contractId) {
        LambdaQueryWrapper<ContractClause> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(ContractClause::getContractId, contractId);
        return contractClauseMapper.selectList(wrapper);
    }

    private List<ClauseDiff> computeDiffs(List<ContractClause> clauses1, List<ContractClause> clauses2) {
        Map<String, ContractClause> v1Map = new LinkedHashMap<>();
        Map<String, ContractClause> v2Map = new LinkedHashMap<>();

        for (ContractClause c : clauses1) {
            String hash = c.getClauseHash() != null ? c.getClauseHash() : "";
            v1Map.put(hash, c);
        }
        for (ContractClause c : clauses2) {
            String hash = c.getClauseHash() != null ? c.getClauseHash() : "";
            v2Map.put(hash, c);
        }

        List<ClauseDiff> diffs = new ArrayList<>();

        // Clauses in v1: check against v2 for matched or removed
        for (Map.Entry<String, ContractClause> entry : v1Map.entrySet()) {
            String hash = entry.getKey();
            ContractClause c1 = entry.getValue();

            if (v2Map.containsKey(hash)) {
                ContractClause c2 = v2Map.get(hash);
                boolean riskChanged = !nullSafeEquals(c1.getRiskLevel(), c2.getRiskLevel());
                String changeType = riskChanged ? "modified" : "unchanged";
                diffs.add(new ClauseDiff(
                        c1.getClauseText(),
                        c2.getClauseText(),
                        c1.getRiskLevel(),
                        c2.getRiskLevel(),
                        c1.getCategory(),
                        changeType));
            } else {
                diffs.add(new ClauseDiff(
                        c1.getClauseText(),
                        null,
                        c1.getRiskLevel(),
                        null,
                        c1.getCategory(),
                        "removed"));
            }
        }

        // Clauses only in v2: added
        for (Map.Entry<String, ContractClause> entry : v2Map.entrySet()) {
            String hash = entry.getKey();
            if (!v1Map.containsKey(hash)) {
                ContractClause c2 = entry.getValue();
                diffs.add(new ClauseDiff(
                        null,
                        c2.getClauseText(),
                        null,
                        c2.getRiskLevel(),
                        c2.getCategory(),
                        "added"));
            }
        }

        return diffs;
    }

    private boolean nullSafeEquals(String a, String b) {
        if (a == null && b == null) return true;
        if (a == null || b == null) return false;
        return a.equals(b);
    }
}
