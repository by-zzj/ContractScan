package com.contractscan.service.email;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);

    private final String fromEmail;

    public EmailService(@Value("${resend.from-email}") String fromEmail) {
        this.fromEmail = fromEmail;
    }

    public void sendInvitationEmail(String toEmail, String workspaceName, String invitationToken, String acceptUrl) {
        log.info("Sending invitation email to={} workspace={} token={}", toEmail, workspaceName, invitationToken);
        // TODO: Integrate with Resend SDK for actual email sending
        // For now, log the invitation for development purposes
    }

    public void sendAnalysisCompleteEmail(String toEmail, String contractName, String workspaceName) {
        log.info("Sending analysis complete email to={} contract={}", toEmail, contractName);
    }

    public void sendQuotaWarningEmail(String toEmail, int used, int limit) {
        log.info("Sending quota warning email to={} used={} limit={}", toEmail, used, limit);
    }

    public void sendObligationReminder(String toEmail, String assigneeName, String obligationTitle,
                                        String contractName, String dueDate, int daysUntilDue) {
        log.info("Sending obligation reminder to={} assignee={} title={} contract={} dueDate={} daysUntilDue={}",
                toEmail, assigneeName, obligationTitle, contractName, dueDate, daysUntilDue);
        // TODO: Integrate with Resend SDK for actual email sending
    }
}
