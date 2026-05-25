package com.contractscan.web;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest
@ActiveProfiles("test")
@DisplayName("ContractScanApplication")
class ContractScanApplicationTests {

    @Test
    @DisplayName("application context loads successfully")
    void contextLoads() {
    }
}
