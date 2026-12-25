package com.librairiepro;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.librairiepro.users.RoleRepository;
import com.librairiepro.users.User;
import com.librairiepro.users.UserRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.Map;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
public class PermissionsSecurityTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private RoleRepository roleRepository;
    @Autowired private PasswordEncoder passwordEncoder;

    @Test
    @DisplayName("Comprehensive Permissions and Security Guarding Test Suite")
    void testPermissionsSecurity() throws Exception {
        // 1. Admin Login
        String adminLoginBody = objectMapper.writeValueAsString(Map.of("username", "admin", "password", "admin"));
        MvcResult adminLoginRes = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(adminLoginBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.roles").isArray())
                .andReturn();

        String adminToken = objectMapper.readTree(adminLoginRes.getResponse().getContentAsString()).get("token").asText();

        // 2. Admin should have full access to reports, exports, settings, network
        mockMvc.perform(get("/api/reports/stock-valuation")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/export/products.csv")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/settings")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/network/info")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        // 3. Create Cashier user
        var cashierRole = roleRepository.findByName("ROLE_CASHIER").orElseThrow();
        User cashier = User.builder()
                .username("cashier_sec_test")
                .password(passwordEncoder.encode("cashier123"))
                .fullName("Test Cashier Security")
                .enabled(true)
                .roles(Set.of(cashierRole))
                .build();
        userRepository.save(cashier);

        // 4. Cashier Login
        String cashierLoginBody = objectMapper.writeValueAsString(Map.of("username", "cashier_sec_test", "password", "cashier123"));
        MvcResult cashierLoginRes = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(cashierLoginBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.permissions").isArray())
                .andReturn();

        String cashierToken = objectMapper.readTree(cashierLoginRes.getResponse().getContentAsString()).get("token").asText();

        // 5. Cashier MUST BE FORBIDDEN (403) from accessing stock valuation report
        mockMvc.perform(get("/api/reports/stock-valuation")
                        .header("Authorization", "Bearer " + cashierToken))
                .andExpect(status().isForbidden());

        // 6. Cashier MUST BE FORBIDDEN (403) from exporting product cost prices and customer debts
        mockMvc.perform(get("/api/export/products.csv")
                        .header("Authorization", "Bearer " + cashierToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/export/customers.csv")
                        .header("Authorization", "Bearer " + cashierToken))
                .andExpect(status().isForbidden());

        // 7. Cashier MUST BE FORBIDDEN (403) from modifying system settings
        mockMvc.perform(put("/api/settings")
                        .header("Authorization", "Bearer " + cashierToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"shop.name\":\"Hacked\"}"))
                .andExpect(status().isForbidden());

        // 8. Cashier MUST BE FORBIDDEN (403) from license administrative actions
        mockMvc.perform(post("/api/license/handshake")
                        .header("Authorization", "Bearer " + cashierToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/license/deactivate")
                        .header("Authorization", "Bearer " + cashierToken))
                .andExpect(status().isForbidden());

        // 9. Cashier MUST BE ALLOWED (200) to access receipt settings for POS printing
        mockMvc.perform(get("/api/settings/receipt")
                        .header("Authorization", "Bearer " + cashierToken))
                .andExpect(status().isOk());

        // 10. Cashier MUST BE ALLOWED (200) to search products for POS sales
        mockMvc.perform(get("/api/products")
                        .header("Authorization", "Bearer " + cashierToken))
                .andExpect(status().isOk());

        // 11. Disable Cashier account in database
        cashier.setEnabled(false);
        userRepository.save(cashier);

        // 12. Cashier's existing token MUST BE REJECTED IMMEDIATELY (401 Unauthorized)
        mockMvc.perform(get("/api/products")
                        .header("Authorization", "Bearer " + cashierToken))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("User account is disabled"));
    }
}
