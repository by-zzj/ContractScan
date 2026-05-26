package com.contractscan.service.approval.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.contractscan.common.dto.ApprovalProcessResponse;
import com.contractscan.common.dto.ApprovalStepDto;
import com.contractscan.common.dto.ApprovalStepResponse;
import com.contractscan.common.dto.ApproveStepRequest;
import com.contractscan.common.dto.CreateApprovalRequest;
import com.contractscan.common.exception.BusinessExceptions;
import com.contractscan.domain.entity.ApprovalProcess;
import com.contractscan.domain.entity.ApprovalStep;
import com.contractscan.domain.entity.Contract;
import com.contractscan.domain.entity.Profile;
import com.contractscan.domain.entity.WorkspaceMember;
import com.contractscan.domain.mapper.ApprovalProcessMapper;
import com.contractscan.domain.mapper.ApprovalStepMapper;
import com.contractscan.domain.mapper.ContractMapper;
import com.contractscan.domain.mapper.ProfileMapper;
import com.contractscan.domain.mapper.WorkspaceMemberMapper;
import com.contractscan.service.approval.ApprovalService;
import com.contractscan.service.email.EmailService;
import com.contractscan.service.notification.NotificationService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class ApprovalServiceImpl implements ApprovalService {

    private static final Logger log = LoggerFactory.getLogger(ApprovalServiceImpl.class);

    private final ApprovalProcessMapper processMapper;
    private final ApprovalStepMapper stepMapper;
    private final ContractMapper contractMapper;
    private final ProfileMapper profileMapper;
    private final WorkspaceMemberMapper workspaceMemberMapper;
    private final EmailService emailService;
    private final NotificationService notificationService;

    public ApprovalServiceImpl(ApprovalProcessMapper processMapper,
                                ApprovalStepMapper stepMapper,
                                ContractMapper contractMapper,
                                ProfileMapper profileMapper,
                                WorkspaceMemberMapper workspaceMemberMapper,
                                EmailService emailService,
                                NotificationService notificationService) {
        this.processMapper = processMapper;
        this.stepMapper = stepMapper;
        this.contractMapper = contractMapper;
        this.profileMapper = profileMapper;
        this.workspaceMemberMapper = workspaceMemberMapper;
        this.emailService = emailService;
        this.notificationService = notificationService;
    }

    @Override
    @Transactional
    public ApprovalProcessResponse createProcess(String userId, CreateApprovalRequest req) {
        Contract contract = contractMapper.selectById(req.contractId());
        if (contract == null) {
            throw BusinessExceptions.notFound("合同");
        }

        ApprovalProcess process = new ApprovalProcess();
        process.setContractId(req.contractId());
        process.setWorkspaceId(contract.getWorkspaceId());
        process.setCreatedBy(userId);
        process.setTitle(req.title());
        process.setStatus("in_progress");
        processMapper.insert(process);

        List<ApprovalStep> savedSteps = new ArrayList<>();
        for (ApprovalStepDto stepDto : req.steps()) {
            ApprovalStep step = new ApprovalStep();
            step.setProcessId(process.getId());
            step.setStepOrder(stepDto.order());
            step.setApproverId(stepDto.approverId());
            step.setStatus("pending");
            stepMapper.insert(step);
            savedSteps.add(step);
        }

        Map<String, Profile> profileCache = new java.util.HashMap<>();
        Profile creator = getProfile(userId, profileCache);

        List<ApprovalStepResponse> stepResponses = savedSteps.stream()
                .map(s -> toStepResponse(s, profileCache))
                .toList();

        for (ApprovalStep step : savedSteps) {
            Profile approver = getProfile(step.getApproverId(), profileCache);
            if (approver != null && approver.getEmail() != null) {
                emailService.sendInvitationEmail(
                        approver.getEmail(),
                        contract.getFileName(),
                        process.getTitle(),
                        req.contractId()
                );
            }
            // Send WebSocket notification to approver
            try {
                notificationService.sendToUser(
                        step.getApproverId(),
                        contract.getWorkspaceId(),
                        "approval.requested",
                        "新的审批请求",
                        "合同\"" + contract.getFileName() + "\"需要您的审批",
                        req.contractId()
                );
            } catch (Exception e) {
                log.warn("Failed to send notification to approver {}: {}", step.getApproverId(), e.getMessage());
            }
        }

        return new ApprovalProcessResponse(
                process.getId(),
                process.getContractId(),
                process.getWorkspaceId(),
                process.getCreatedBy(),
                creator != null ? creator.getFullName() : null,
                process.getTitle(),
                process.getStatus(),
                process.getCreatedAt(),
                process.getUpdatedAt(),
                stepResponses
        );
    }

    @Override
    public List<ApprovalProcessResponse> listProcesses(String workspaceId, String contractId) {
        LambdaQueryWrapper<ApprovalProcess> query = new LambdaQueryWrapper<>();
        query.eq(ApprovalProcess::getWorkspaceId, workspaceId)
                .orderByDesc(ApprovalProcess::getCreatedAt);

        if (contractId != null && !contractId.isBlank()) {
            query.eq(ApprovalProcess::getContractId, contractId);
        }

        List<ApprovalProcess> processes = processMapper.selectList(query);

        if (processes.isEmpty()) {
            return List.of();
        }

        List<String> processIds = processes.stream()
                .map(ApprovalProcess::getId)
                .toList();

        LambdaQueryWrapper<ApprovalStep> stepQuery = new LambdaQueryWrapper<>();
        stepQuery.in(ApprovalStep::getProcessId, processIds)
                .orderByAsc(ApprovalStep::getStepOrder);
        List<ApprovalStep> allSteps = stepMapper.selectList(stepQuery);

        Map<String, List<ApprovalStep>> stepsByProcess = allSteps.stream()
                .collect(Collectors.groupingBy(ApprovalStep::getProcessId));

        Map<String, Profile> profileCache = new java.util.HashMap<>();

        return processes.stream()
                .map(p -> {
                    Profile creator = getProfile(p.getCreatedBy(), profileCache);
                    List<ApprovalStep> steps = stepsByProcess.getOrDefault(p.getId(), List.of());
                    List<ApprovalStepResponse> stepResponses = steps.stream()
                            .map(s -> toStepResponse(s, profileCache))
                            .toList();
                    return new ApprovalProcessResponse(
                            p.getId(),
                            p.getContractId(),
                            p.getWorkspaceId(),
                            p.getCreatedBy(),
                            creator != null ? creator.getFullName() : null,
                            p.getTitle(),
                            p.getStatus(),
                            p.getCreatedAt(),
                            p.getUpdatedAt(),
                            stepResponses
                    );
                })
                .toList();
    }

    @Override
    public ApprovalProcessResponse getProcess(String processId) {
        ApprovalProcess process = findProcessOrThrow(processId);

        LambdaQueryWrapper<ApprovalStep> stepQuery = new LambdaQueryWrapper<>();
        stepQuery.eq(ApprovalStep::getProcessId, processId)
                .orderByAsc(ApprovalStep::getStepOrder);
        List<ApprovalStep> steps = stepMapper.selectList(stepQuery);

        Map<String, Profile> profileCache = new java.util.HashMap<>();
        Profile creator = getProfile(process.getCreatedBy(), profileCache);

        List<ApprovalStepResponse> stepResponses = steps.stream()
                .map(s -> toStepResponse(s, profileCache))
                .toList();

        return new ApprovalProcessResponse(
                process.getId(),
                process.getContractId(),
                process.getWorkspaceId(),
                process.getCreatedBy(),
                creator != null ? creator.getFullName() : null,
                process.getTitle(),
                process.getStatus(),
                process.getCreatedAt(),
                process.getUpdatedAt(),
                stepResponses
        );
    }

    @Override
    @Transactional
    public void approveStep(String userId, String stepId, ApproveStepRequest req) {
        ApprovalStep step = findStepOrThrow(stepId);

        if (!"pending".equals(step.getStatus())) {
            throw BusinessExceptions.conflict("该步骤已经被处理");
        }

        boolean approved = "approved".equalsIgnoreCase(req.decision());
        boolean rejected = "rejected".equalsIgnoreCase(req.decision());

        if (!approved && !rejected) {
            throw BusinessExceptions.validationError(
                    List.of(new com.contractscan.common.exception.AppException.ErrorDetail(
                            "decision", "decision必须是approved或rejected", "INVALID_DECISION"))
            );
        }

        if (!step.getApproverId().equals(userId)) {
            throw BusinessExceptions.forbidden();
        }

        step.setStatus(approved ? "approved" : "rejected");
        step.setComment(req.comment());
        step.setDecidedAt(LocalDateTime.now());
        stepMapper.updateById(step);

        ApprovalProcess process = findProcessOrThrow(step.getProcessId());

        // Notify process creator of step decision
        try {
            String stepAction = approved ? "已通过" : "已驳回";
            notificationService.sendToUser(
                    process.getCreatedBy(),
                    process.getWorkspaceId(),
                    approved ? "approval.step_approved" : "approval.step_rejected",
                    "审批步骤" + stepAction,
                    "流程\"" + process.getTitle() + "\"的一个审批步骤已" + stepAction,
                    process.getContractId()
            );
        } catch (Exception e) {
            log.warn("Failed to send notification for step decision: {}", e.getMessage());
        }

        if (rejected) {
            process.setStatus("rejected");
            processMapper.updateById(process);

            // Notify creator of rejection
            try {
                notificationService.sendToUser(
                        process.getCreatedBy(),
                        process.getWorkspaceId(),
                        "approval.process_rejected",
                        "审批流程被驳回",
                        "流程\"" + process.getTitle() + "\"已被驳回",
                        process.getContractId()
                );
            } catch (Exception e) {
                log.warn("Failed to send notification for process rejection: {}", e.getMessage());
            }
            return;
        }

        LambdaQueryWrapper<ApprovalStep> stepQuery = new LambdaQueryWrapper<>();
        stepQuery.eq(ApprovalStep::getProcessId, step.getProcessId());
        List<ApprovalStep> allSteps = stepMapper.selectList(stepQuery);

        boolean allApproved = allSteps.stream().allMatch(s -> "approved".equals(s.getStatus()));

        if (allApproved) {
            process.setStatus("approved");
            processMapper.updateById(process);

            // Notify creator of approval completion
            try {
                notificationService.sendToUser(
                        process.getCreatedBy(),
                        process.getWorkspaceId(),
                        "approval.process_approved",
                        "审批流程已通过",
                        "流程\"" + process.getTitle() + "\"的所有审批步骤已通过",
                        process.getContractId()
                );
            } catch (Exception e) {
                log.warn("Failed to send notification for process approval: {}", e.getMessage());
            }
        }
    }

    @Override
    @Transactional
    public void cancelProcess(String userId, String processId) {
        ApprovalProcess process = findProcessOrThrow(processId);

        if (!process.getCreatedBy().equals(userId)) {
            throw BusinessExceptions.forbidden();
        }

        if ("approved".equals(process.getStatus()) || "rejected".equals(process.getStatus())
                || "cancelled".equals(process.getStatus())) {
            throw BusinessExceptions.conflict("该审批流程已结束，无法取消");
        }

        process.setStatus("cancelled");
        processMapper.updateById(process);
    }

    private ApprovalProcess findProcessOrThrow(String processId) {
        ApprovalProcess process = processMapper.selectById(processId);
        if (process == null) {
            throw BusinessExceptions.notFound("审批流程");
        }
        return process;
    }

    private ApprovalStep findStepOrThrow(String stepId) {
        ApprovalStep step = stepMapper.selectById(stepId);
        if (step == null) {
            throw BusinessExceptions.notFound("审批步骤");
        }
        return step;
    }

    private ApprovalStepResponse toStepResponse(ApprovalStep step, Map<String, Profile> profileCache) {
        Profile approver = getProfile(step.getApproverId(), profileCache);
        return new ApprovalStepResponse(
                step.getId(),
                step.getProcessId(),
                step.getStepOrder(),
                step.getApproverId(),
                approver != null ? approver.getFullName() : null,
                step.getStatus(),
                step.getComment(),
                step.getDecidedAt(),
                step.getCreatedAt()
        );
    }

    private Profile getProfile(String userId, Map<String, Profile> cache) {
        if (userId == null) {
            return null;
        }
        return cache.computeIfAbsent(userId, profileMapper::selectById);
    }
}
