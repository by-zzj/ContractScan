package com.contractscan.service.obligation.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.contractscan.common.dto.ObligationRequest;
import com.contractscan.common.dto.ObligationResponse;
import com.contractscan.common.dto.ObligationStats;
import com.contractscan.common.exception.BusinessExceptions;
import com.contractscan.domain.entity.Contract;
import com.contractscan.domain.entity.Obligation;
import com.contractscan.domain.entity.Profile;
import com.contractscan.domain.mapper.ContractMapper;
import com.contractscan.domain.mapper.ObligationMapper;
import com.contractscan.domain.mapper.ProfileMapper;
import com.contractscan.service.obligation.ObligationService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class ObligationServiceImpl implements ObligationService {

    private final ObligationMapper obligationMapper;
    private final ContractMapper contractMapper;
    private final ProfileMapper profileMapper;

    public ObligationServiceImpl(ObligationMapper obligationMapper,
                                  ContractMapper contractMapper,
                                  ProfileMapper profileMapper) {
        this.obligationMapper = obligationMapper;
        this.contractMapper = contractMapper;
        this.profileMapper = profileMapper;
    }

    @Override
    public List<ObligationResponse> getContractObligations(String contractId) {
        LambdaQueryWrapper<Obligation> query = new LambdaQueryWrapper<>();
        query.eq(Obligation::getContractId, contractId)
                .orderByAsc(Obligation::getDueDate);

        return obligationMapper.selectList(query).stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    @Transactional
    public ObligationResponse createObligation(String userId, ObligationRequest req) {
        Contract contract = contractMapper.selectById(req.contractId());
        if (contract == null) {
            throw BusinessExceptions.notFound("合同");
        }

        Obligation entity = new Obligation();
        entity.setContractId(req.contractId());
        entity.setWorkspaceId(req.workspaceId());
        entity.setClauseId(req.clauseId());
        entity.setTitle(req.title());
        entity.setDescription(req.description());
        entity.setObligationType(req.obligationType() != null ? req.obligationType() : "general");
        entity.setDueDate(req.dueDate());
        entity.setStatus("pending");
        entity.setPriority(req.priority() != null ? req.priority() : "medium");
        entity.setAssignedTo(req.assigneeId());
        entity.setReminderDays(req.reminderDays() > 0 ? req.reminderDays() : 7);

        obligationMapper.insert(entity);
        return toResponse(entity);
    }

    @Override
    public ObligationResponse getObligation(String id) {
        Obligation entity = obligationMapper.selectById(id);
        if (entity == null) {
            throw BusinessExceptions.notFound("义务");
        }
        return toResponse(entity);
    }

    @Override
    @Transactional
    public ObligationResponse updateStatus(String id, String status) {
        Obligation entity = obligationMapper.selectById(id);
        if (entity == null) {
            throw BusinessExceptions.notFound("义务");
        }

        entity.setStatus(status);
        if ("completed".equals(status)) {
            entity.setCompletedAt(LocalDateTime.now());
        } else if ("pending".equals(status)) {
            entity.setCompletedAt(null);
        }

        obligationMapper.updateById(entity);
        return toResponse(entity);
    }

    @Override
    @Transactional
    public void deleteObligation(String id, String userId) {
        Obligation entity = obligationMapper.selectById(id);
        if (entity == null) {
            throw BusinessExceptions.notFound("义务");
        }
        obligationMapper.deleteById(id);
    }

    @Override
    public ObligationStats getStats(String workspaceId) {
        long total = obligationMapper.selectCount(
                new LambdaQueryWrapper<Obligation>()
                        .eq(Obligation::getWorkspaceId, workspaceId));
        long pending = obligationMapper.selectCount(
                new LambdaQueryWrapper<Obligation>()
                        .eq(Obligation::getWorkspaceId, workspaceId)
                        .eq(Obligation::getStatus, "pending"));
        long inProgress = obligationMapper.selectCount(
                new LambdaQueryWrapper<Obligation>()
                        .eq(Obligation::getWorkspaceId, workspaceId)
                        .eq(Obligation::getStatus, "in_progress"));
        long completed = obligationMapper.selectCount(
                new LambdaQueryWrapper<Obligation>()
                        .eq(Obligation::getWorkspaceId, workspaceId)
                        .eq(Obligation::getStatus, "completed"));
        long overdue = obligationMapper.selectCount(
                new LambdaQueryWrapper<Obligation>()
                        .eq(Obligation::getWorkspaceId, workspaceId)
                        .eq(Obligation::getStatus, "overdue"));
        long waived = obligationMapper.selectCount(
                new LambdaQueryWrapper<Obligation>()
                        .eq(Obligation::getWorkspaceId, workspaceId)
                        .eq(Obligation::getStatus, "waived"));

        return new ObligationStats((int) total, (int) pending, (int) inProgress,
                (int) completed, (int) overdue, (int) waived);
    }

    @Override
    public List<ObligationResponse> getUpcomingDue(int days) {
        int actualDays = days > 0 ? days : 7;
        List<Obligation> obligations = obligationMapper.findUpcomingDue(actualDays);
        return obligations.stream()
                .map(this::toResponse)
                .toList();
    }

    private ObligationResponse toResponse(Obligation entity) {
        String assigneeName = null;
        if (entity.getAssignedTo() != null) {
            Profile profile = profileMapper.selectById(entity.getAssignedTo());
            if (profile != null) {
                assigneeName = profile.getFullName();
            }
        }

        return new ObligationResponse(
                entity.getId(),
                entity.getContractId(),
                entity.getWorkspaceId(),
                entity.getClauseId(),
                entity.getTitle(),
                entity.getDescription(),
                entity.getObligationType(),
                entity.getDueDate(),
                entity.getCompletedAt(),
                entity.getStatus(),
                entity.getPriority(),
                entity.getAssignedTo(),
                assigneeName,
                entity.getReminderDays() != null ? entity.getReminderDays() : 7,
                entity.getLastRemindedAt(),
                entity.getCreatedAt(),
                entity.getUpdatedAt()
        );
    }
}
