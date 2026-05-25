package com.contractscan.service.email;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThatCode;

@DisplayName("EmailService")
class EmailServiceTest {

    private EmailService emailService;

    @BeforeEach
    void setUp() {
        emailService = new EmailService("noreply@contractscan.com");
    }

    @Test
    @DisplayName("sendInvitationEmail does not throw")
    void sendInvitationEmailShouldNotThrow() {
        assertThatCode(() ->
                emailService.sendInvitationEmail("user@example.com", "My Workspace", "token-123", "https://app.example.com/accept"))
                .doesNotThrowAnyException();
    }

    @Test
    @DisplayName("sendAnalysisCompleteEmail does not throw")
    void sendAnalysisCompleteEmailShouldNotThrow() {
        assertThatCode(() ->
                emailService.sendAnalysisCompleteEmail("user@example.com", "contract.pdf", "My Workspace"))
                .doesNotThrowAnyException();
    }

    @Test
    @DisplayName("sendQuotaWarningEmail does not throw")
    void sendQuotaWarningEmailShouldNotThrow() {
        assertThatCode(() ->
                emailService.sendQuotaWarningEmail("user@example.com", 8, 10))
                .doesNotThrowAnyException();
    }
}
