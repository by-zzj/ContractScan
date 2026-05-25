package com.contractscan.web.controller;

import com.contractscan.service.auth.JwtTokenProvider;
import com.contractscan.service.billing.BillingService;
import com.contractscan.service.ratelimit.RateLimitService;
import com.contractscan.web.security.JwtAuthFilter;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Collections;

import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(BillingController.class)
@AutoConfigureMockMvc(addFilters = false)
@ActiveProfiles("test")
@DisplayName("BillingController")
class BillingControllerTest {

    @Autowired MockMvc mockMvc;

    @MockBean BillingService billingService;
    @MockBean JwtTokenProvider jwtTokenProvider;
    @MockBean JwtAuthFilter jwtAuthFilter;
    @MockBean RateLimitService rateLimitService;

    private static final String USER_ID = "test-user-id";

    @BeforeEach
    void setUp() {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(USER_ID, null, Collections.emptyList()));
        when(rateLimitService.tryConsume(anyString(), anyInt(), anyInt())).thenReturn(true);
    }

    @Nested
    @DisplayName("POST /api/billing/create-checkout-session")
    class CreateCheckoutSessionTests {

        @Test
        @DisplayName("returns checkout URL on valid request")
        void shouldReturnCheckoutUrl() throws Exception {
            when(billingService.createCheckoutSession(eq(USER_ID), eq("price_pro_monthly")))
                    .thenReturn("https://checkout.stripe.com/mock/pay/cs_test123");

            mockMvc.perform(post("/api/billing/create-checkout-session")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                {"priceId":"price_pro_monthly","plan":"pro"}
                                """))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.url").value("https://checkout.stripe.com/mock/pay/cs_test123"));

            verify(billingService).createCheckoutSession(USER_ID, "price_pro_monthly");
        }

        @Test
        @DisplayName("returns 400 when priceId is blank")
        void shouldReturnBadRequestForBlankPriceId() throws Exception {
            mockMvc.perform(post("/api/billing/create-checkout-session")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                {"priceId":"","plan":"pro"}
                                """))
                    .andExpect(status().isBadRequest());
        }

        @Test
        @DisplayName("returns 400 when JSON body is invalid")
        void shouldReturnBadRequestForInvalidJsonBody() throws Exception {
            mockMvc.perform(post("/api/billing/create-checkout-session")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("this is not valid json"))
                    .andExpect(status().isBadRequest());
        }
    }

    @Nested
    @DisplayName("POST /api/billing/customer-portal")
    class CustomerPortalTests {

        @Test
        @DisplayName("returns portal URL")
        void shouldReturnPortalUrl() throws Exception {
            when(billingService.createCustomerPortal(USER_ID))
                    .thenReturn("https://billing.stripe.com/mock/session/bps_test123");

            mockMvc.perform(post("/api/billing/customer-portal")
                            .contentType(MediaType.APPLICATION_JSON))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.url").value("https://billing.stripe.com/mock/session/bps_test123"));

            verify(billingService).createCustomerPortal(USER_ID);
        }

        @Test
        @DisplayName("returns 500 when BillingService throws exception")
        void shouldReturnInternalErrorWhenBillingServiceThrows() throws Exception {
            when(billingService.createCustomerPortal(USER_ID))
                    .thenThrow(new RuntimeException("stripe error"));

            mockMvc.perform(post("/api/billing/customer-portal")
                            .contentType(MediaType.APPLICATION_JSON))
                    .andExpect(status().isInternalServerError())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.error.code").value("INTERNAL_ERROR"));
        }
    }
}
