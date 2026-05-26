package com.contractscan.service.obligation;

import com.contractscan.domain.entity.Contract;
import com.contractscan.domain.entity.Obligation;
import com.contractscan.domain.entity.Profile;
import com.contractscan.domain.mapper.ContractMapper;
import com.contractscan.domain.mapper.ObligationMapper;
import com.contractscan.domain.mapper.ProfileMapper;
import com.contractscan.service.email.EmailService;
import com.contractscan.service.notification.NotificationService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.List;

@Component
public class ObligationReminderScheduler {

    private static final Logger log = LoggerFactory.getLogger(ObligationReminderScheduler.class);

    private final ObligationMapper obligationMapper;
    private final ContractMapper contractMapper;
    private final ProfileMapper profileMapper;
    private final EmailService emailService;
    private final NotificationService notificationService;

    public ObligationReminderScheduler(ObligationMapper obligationMapper,
                                        ContractMapper contractMapper,
                                        ProfileMapper profileMapper,
                                        EmailService emailService,
                                        NotificationService notificationService) {
        this.obligationMapper = obligationMapper;
        this.contractMapper = contractMapper;
        this.profileMapper = profileMapper;
        this.emailService = emailService;
        this.notificationService = notificationService;
    }

    @Scheduled(cron = "0 0 9 * * *") // 9 AM daily
    public void sendDueReminders() {
        log.info("Starting scheduled obligation due reminder check");

        List<Obligation> upcoming = obligationMapper.findUpcomingDue(30);
        log.info("Found {} obligations due within 30 days requiring reminders", upcoming.size());

        for (Obligation ob : upcoming) {
            try {
                Contract contract = contractMapper.selectById(ob.getContractId());
                String contractName = contract != null ? contract.getFileName() : "未知合同";

                int daysUntilDue = ob.getDueDate() != null
                        ? (int) java.time.temporal.ChronoUnit.DAYS.between(
                                java.time.LocalDate.now(), ob.getDueDate())
                        : -1;

                if (daysUntilDue < 0) {
                    // Overdue — mark as overdue
                    ob.setStatus("overdue");
                    obligationMapper.updateById(ob);
                    log.info("Marked obligation {} ({}) as overdue", ob.getId(), ob.getTitle());

                    // Send notification for overdue obligation
                    if (ob.getAssignedTo() != null) {
                        try {
                            notificationService.sendToUser(
                                    ob.getAssignedTo(),
                                    ob.getWorkspaceId(),
                                    "obligation.overdue",
                                    "合同义务已逾期",
                                    "合同\"" + contractName + "\"的义务\"" + ob.getTitle() + "\"已逾期",
                                    ob.getContractId()
                            );
                        } catch (Exception e) {
                            log.warn("Failed to send overdue notification: {}", e.getMessage());
                        }
                    }
                    continue;
                }

                if (daysUntilDue > ob.getReminderDays()) {
                    continue; // Not yet within reminder window
                }

                // Send reminder to assignee
                if (ob.getAssignedTo() != null) {
                    Profile profile = profileMapper.selectById(ob.getAssignedTo());
                    if (profile != null && profile.getEmail() != null) {
                        emailService.sendObligationReminder(
                                profile.getEmail(),
                                profile.getFullName() != null ? profile.getFullName() : "用户",
                                ob.getTitle(),
                                contractName,
                                ob.getDueDate() != null ? ob.getDueDate().toString() : "未设置",
                                daysUntilDue);
                    }

                    // Send WebSocket notification
                    try {
                        notificationService.sendToUser(
                                ob.getAssignedTo(),
                                ob.getWorkspaceId(),
                                "obligation.due_soon",
                                "合同义务即将到期",
                                "合同\"" + contractName + "\"的义务\"" + ob.getTitle()
                                        + "\"将在" + daysUntilDue + "天后到期",
                                ob.getContractId()
                        );
                    } catch (Exception e) {
                        log.warn("Failed to send reminder notification: {}", e.getMessage());
                    }
                }

                ob.setLastRemindedAt(LocalDateTime.now());
                obligationMapper.updateById(ob);
            } catch (Exception e) {
                log.error("Failed to process reminder for obligation {}: {}", ob.getId(), e.getMessage(), e);
            }
        }

        log.info("Completed obligation due reminder check");
    }

    @Scheduled(cron = "0 0 3 * * *") // 3 AM daily — auto-mark overdue
    public void autoMarkOverdue() {
        log.info("Starting auto-mark overdue check");

        List<Obligation> pending = obligationMapper.findUpcomingDue(365);
        for (Obligation ob : pending) {
            if (ob.getDueDate() != null
                    && ob.getDueDate().isBefore(java.time.LocalDate.now())
                    && !"overdue".equals(ob.getStatus())) {
                ob.setStatus("overdue");
                obligationMapper.updateById(ob);
                log.info("Auto-marked obligation {} ({}) as overdue", ob.getId(), ob.getTitle());

                // Send notification for auto-marked overdue
                if (ob.getAssignedTo() != null) {
                    try {
                        Contract contract = contractMapper.selectById(ob.getContractId());
                        String contractName = contract != null ? contract.getFileName() : "未知合同";
                        notificationService.sendToUser(
                                ob.getAssignedTo(),
                                ob.getWorkspaceId(),
                                "obligation.overdue",
                                "合同义务已逾期",
                                "合同\"" + contractName + "\"的义务\"" + ob.getTitle() + "\"已逾期",
                                ob.getContractId()
                        );
                    } catch (Exception e) {
                        log.warn("Failed to send overdue notification: {}", e.getMessage());
                    }
                }
            }
        }

        log.info("Completed auto-mark overdue check");
    }
}
