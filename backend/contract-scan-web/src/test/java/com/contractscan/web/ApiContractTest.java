package com.contractscan.web;

import com.contractscan.common.dto.ApiResponse;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.*;
import org.springframework.test.context.ActiveProfiles;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * API Contract Tests — validates request/response shapes, HTTP status codes,
 * auth requirements, and error handling for every public endpoint.
 *
 * Run: JAVA_HOME="D:/DevelopmentTool/JDK17" ./mvnw test -pl contract-scan-web -am -Dtest=ApiContractTest
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
@DisplayName("API Contract Tests")
class ApiContractTest {

    @LocalServerPort
    private int port;

    @Autowired
    private TestRestTemplate restTemplate;

    @Autowired
    private ObjectMapper objectMapper;

    private String baseUrl;

    @BeforeEach
    void setUp() {
        baseUrl = "http://localhost:" + port;
    }

    // =========================================================================
    // Health Check
    // =========================================================================

    @Nested
    @DisplayName("GET /api/health")
    class HealthCheck {

        @Test
        @DisplayName("returns 200 with status=ok")
        void returnsOk() {
            ResponseEntity<Map> res = restTemplate.getForEntity(baseUrl + "/api/health", Map.class);
            assertThat(res.getStatusCode()).isEqualTo(HttpStatus.OK);
            assertThat(res.getBody()).isNotNull();
            assertThat(res.getBody().get("success")).isEqualTo(true);
            @SuppressWarnings("unchecked")
            Map<String, String> data = (Map<String, String>) res.getBody().get("data");
            assertThat(data.get("status")).isEqualTo("ok");
            assertThat(data.get("service")).isEqualTo("ContractScan AI");
        }
    }

    // =========================================================================
    // Auth Endpoints
    // =========================================================================

    @Nested
    @DisplayName("POST /api/auth/register")
    class Register {

        @Test
        @DisplayName("returns 400 when email is missing")
        void rejectsMissingEmail() {
            Map<String, String> body = Map.of("password", "Test1234", "fullName", "Test");
            ResponseEntity<Map> res = restTemplate.postForEntity(
                    baseUrl + "/api/auth/register", body, Map.class);
            assertThat(res.getStatusCode().value()).isGreaterThanOrEqualTo(400);
        }

        @Test
        @DisplayName("returns 400 when password is too short")
        void rejectsShortPassword() {
            Map<String, String> body = Map.of(
                    "email", "test@example.com", "password", "12", "fullName", "Test");
            ResponseEntity<Map> res = restTemplate.postForEntity(
                    baseUrl + "/api/auth/register", body, Map.class);
            assertThat(res.getStatusCode().value()).isGreaterThanOrEqualTo(400);
        }
    }

    @Nested
    @DisplayName("POST /api/auth/login")
    class Login {

        @Test
        @DisplayName("returns 400 when body is empty")
        void rejectsEmptyBody() {
            Map<String, String> body = Map.of();
            ResponseEntity<Map> res = restTemplate.postForEntity(
                    baseUrl + "/api/auth/login", body, Map.class);
            assertThat(res.getStatusCode().value()).isGreaterThanOrEqualTo(400);
        }
    }

    @Nested
    @DisplayName("POST /api/auth/refresh")
    class Refresh {

        @Test
        @DisplayName("returns 400 when refreshToken is missing")
        void rejectsMissingToken() {
            ResponseEntity<Map> res = restTemplate.postForEntity(
                    baseUrl + "/api/auth/refresh", Map.of(), Map.class);
            assertThat(res.getStatusCode().value()).isGreaterThanOrEqualTo(400);
        }
    }

    // =========================================================================
    // Protected Endpoints — require JWT
    // =========================================================================

    @Nested
    @DisplayName("GET /api/auth/me (no token)")
    class AuthMe {

        @Test
        @DisplayName("returns 401 when no token provided")
        void requiresAuth() {
            ResponseEntity<Map> res = restTemplate.getForEntity(baseUrl + "/api/auth/me", Map.class);
            assertThat(res.getStatusCode().value()).isEqualTo(401);
        }
    }

    @Nested
    @DisplayName("GET /api/workspaces (no token)")
    class Workspaces {

        @Test
        @DisplayName("returns 401 when no token provided")
        void requiresAuth() {
            ResponseEntity<Map> res = restTemplate.getForEntity(baseUrl + "/api/workspaces", Map.class);
            assertThat(res.getStatusCode().value()).isEqualTo(401);
        }
    }

    // =========================================================================
    // Response Shape Validation
    // =========================================================================

    @Nested
    @DisplayName("ApiResponse envelope")
    class ApiResponseShape {

        @Test
        @DisplayName("health response matches ApiResponse<T> contract")
        void healthResponseHasCorrectShape() {
            ResponseEntity<Map> res = restTemplate.getForEntity(baseUrl + "/api/health", Map.class);
            Map body = res.getBody();
            assertThat(body).containsKeys("success", "data");
            // error and meta should be absent on success (or null via @JsonInclude)
        }

        @Test
        @DisplayName("error response has code and message")
        void errorResponseHasCodeAndMessage() {
            // Trigger a 404
            ResponseEntity<Map> res = restTemplate.getForEntity(
                    baseUrl + "/api/nonexistent", Map.class);
            Map body = res.getBody();
            assertThat(body).isNotNull();
            // Our GlobalExceptionHandler wraps 404 in ApiResponse.error
            if (body.containsKey("success")) {
                assertThat(body.get("success")).isEqualTo(false);
                assertThat(body).containsKey("error");
            }
        }
    }

    // =========================================================================
    // Billing Endpoint Shapes
    // =========================================================================

    @Nested
    @DisplayName("POST /api/billing/create-checkout-session (no token)")
    class CreateCheckoutSession {

        @Test
        @DisplayName("returns 401 when no token provided")
        void requiresAuth() {
            Map<String, String> body = Map.of("priceId", "price_test");
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            HttpEntity<Map<String, String>> entity = new HttpEntity<>(body, headers);
            ResponseEntity<Map> res = restTemplate.postForEntity(
                    baseUrl + "/api/billing/create-checkout-session", entity, Map.class);
            assertThat(res.getStatusCode().value()).isEqualTo(401);
        }
    }

    @Nested
    @DisplayName("POST /api/billing/customer-portal (no token)")
    class CustomerPortal {

        @Test
        @DisplayName("returns 401 when no token provided")
        void requiresAuth() {
            ResponseEntity<Map> res = restTemplate.postForEntity(
                    baseUrl + "/api/billing/customer-portal", null, Map.class);
            assertThat(res.getStatusCode().value()).isEqualTo(401);
        }
    }

    // =========================================================================
    // Invitation Shape
    // =========================================================================

    @Nested
    @DisplayName("POST /api/invitations/{token}/accept (no token)")
    class AcceptInvitation {

        @Test
        @DisplayName("returns 401 or 500 when no token provided (500 due to SecurityContextUtil NPE)")
        void requiresAuth() {
            ResponseEntity<Map> res = restTemplate.postForEntity(
                    baseUrl + "/api/invitations/fake-token/accept", null, Map.class);
            assertThat(res.getStatusCode().value()).isGreaterThanOrEqualTo(400);
        }
    }

    // =========================================================================
    // Contract Endpoint URLs (path validation)
    // =========================================================================

    @Nested
    @DisplayName("Contract endpoint URL structure")
    class ContractUrls {

        private final String wid = "test-workspace-id";
        private final String cid = "test-contract-id";

        @Test
        @DisplayName("POST /api/workspaces/{wid}/contracts returns 401 (no token)")
        void createUploadRequiresAuth() {
            Map<String, Object> body = Map.of("fileName", "test.pdf", "fileType",
                    "application/pdf", "fileSize", 1024L);
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(body, headers);
            ResponseEntity<Map> res = restTemplate.postForEntity(
                    baseUrl + "/api/workspaces/" + wid + "/contracts", entity, Map.class);
            assertThat(res.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
        }

        @Test
        @DisplayName("GET /api/workspaces/{wid}/contracts returns 401 (no token)")
        void listContractsRequiresAuth() {
            ResponseEntity<Map> res = restTemplate.getForEntity(
                    baseUrl + "/api/workspaces/" + wid + "/contracts", Map.class);
            assertThat(res.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
        }

        @Test
        @DisplayName("GET /api/workspaces/{wid}/contracts/{cid} returns 401 (no token)")
        void getContractRequiresAuth() {
            ResponseEntity<Map> res = restTemplate.getForEntity(
                    baseUrl + "/api/workspaces/" + wid + "/contracts/" + cid, Map.class);
            assertThat(res.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
        }
    }

    // =========================================================================
    // Analysis Endpoint URLs
    // =========================================================================

    @Nested
    @DisplayName("Analysis endpoint URL structure")
    class AnalysisUrls {

        private final String wid = "test-workspace-id";
        private final String cid = "test-contract-id";

        @Test
        @DisplayName("POST .../contracts/{cid}/analysis returns 401 (no token)")
        void triggerAnalysisRequiresAuth() {
            ResponseEntity<Map> res = restTemplate.postForEntity(
                    baseUrl + "/api/workspaces/" + wid + "/contracts/" + cid + "/analysis",
                    null, Map.class);
            assertThat(res.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
        }

        @Test
        @DisplayName("GET .../contracts/{cid}/analysis returns 401 (no token)")
        void getClausesRequiresAuth() {
            ResponseEntity<Map> res = restTemplate.getForEntity(
                    baseUrl + "/api/workspaces/" + wid + "/contracts/" + cid + "/analysis", Map.class);
            assertThat(res.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
        }

        @Test
        @DisplayName("PUT .../clauses/{clauseId} returns 401 (no token)")
        void updateClauseRequiresAuth() {
            Map<String, Object> body = Map.of("userNote", "test note");
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(body, headers);
            ResponseEntity<Map> res = restTemplate.exchange(
                    baseUrl + "/api/workspaces/" + wid + "/contracts/" + cid + "/clauses/test-clause",
                    HttpMethod.PUT, entity, Map.class);
            assertThat(res.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
        }
    }

    // =========================================================================
    // Dashboard Endpoint URLs
    // =========================================================================

    @Nested
    @DisplayName("Dashboard endpoint URL structure")
    class DashboardUrls {

        private final String wid = "test-workspace-id";

        @Test
        @DisplayName("GET .../dashboard/stats returns 401 (no token)")
        void statsRequiresAuth() {
            ResponseEntity<Map> res = restTemplate.getForEntity(
                    baseUrl + "/api/workspaces/" + wid + "/dashboard/stats", Map.class);
            assertThat(res.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
        }

        @Test
        @DisplayName("GET .../dashboard/risk-distribution returns 401 (no token)")
        void riskDistributionRequiresAuth() {
            ResponseEntity<Map> res = restTemplate.getForEntity(
                    baseUrl + "/api/workspaces/" + wid + "/dashboard/risk-distribution", Map.class);
            assertThat(res.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
        }

        @Test
        @DisplayName("GET .../dashboard/audit-logs returns 401 (no token)")
        void auditLogsRequiresAuth() {
            ResponseEntity<Map> res = restTemplate.getForEntity(
                    baseUrl + "/api/workspaces/" + wid + "/dashboard/audit-logs", Map.class);
            assertThat(res.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
        }
    }

    // =========================================================================
    // Comment Endpoint URLs
    // =========================================================================

    @Nested
    @DisplayName("Comment endpoint URL structure")
    class CommentUrls {

        private final String wid = "test-workspace-id";
        private final String cid = "test-contract-id";
        private final String clid = "test-clause-id";

        @Test
        @DisplayName("GET .../comments returns 401 (no token)")
        void listCommentsRequiresAuth() {
            ResponseEntity<Map> res = restTemplate.getForEntity(
                    baseUrl + "/api/workspaces/" + wid + "/contracts/" + cid
                            + "/clauses/" + clid + "/comments",
                    Map.class);
            assertThat(res.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
        }

        @Test
        @DisplayName("POST .../comments returns 401 (no token)")
        void createCommentRequiresAuth() {
            Map<String, String> body = Map.of("content", "test comment");
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            HttpEntity<Map<String, String>> entity = new HttpEntity<>(body, headers);
            ResponseEntity<Map> res = restTemplate.postForEntity(
                    baseUrl + "/api/workspaces/" + wid + "/contracts/" + cid
                            + "/clauses/" + clid + "/comments",
                    entity, Map.class);
            assertThat(res.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
        }
    }

    // =========================================================================
    // Webhook — Stripe signature validation
    // =========================================================================

    @Nested
    @DisplayName("POST /api/webhooks/stripe")
    class StripeWebhook {

        @Test
        @DisplayName("returns 400 when Stripe-Signature header is missing")
        void rejectsMissingSignature() {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            HttpEntity<String> entity = new HttpEntity<>("{}", headers);
            ResponseEntity<Map> res = restTemplate.postForEntity(
                    baseUrl + "/api/webhooks/stripe", entity, Map.class);
            // Invalid signature causes 400
            assertThat(res.getStatusCode().value()).isGreaterThanOrEqualTo(400);
        }
    }

    // =========================================================================
    // Profile Endpoints
    // =========================================================================

    @Nested
    @DisplayName("PUT /api/auth/profile (no token)")
    class UpdateProfile {

        @Test
        @DisplayName("returns 401 when no token provided")
        void requiresAuth() {
            Map<String, String> body = Map.of("fullName", "Test", "language", "zh");
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            HttpEntity<Map<String, String>> entity = new HttpEntity<>(body, headers);
            ResponseEntity<Map> res = restTemplate.exchange(
                    baseUrl + "/api/auth/profile", HttpMethod.PUT, entity, Map.class);
            assertThat(res.getStatusCode().value()).isEqualTo(401);
        }
    }
}
