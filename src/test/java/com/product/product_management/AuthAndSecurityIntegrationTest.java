package com.product.product_management;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import com.product.product_management.entity.User;
import com.product.product_management.repository.RoleRepository;
import com.product.product_management.repository.UserRepository;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AuthAndSecurityIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Test
    void registerLoginAndProtectPasswordAndRbac() throws Exception {
        String registerEmail = "alice.auth@example.com";
        Map<String, Object> registerBody = Map.of(
                "name", "Alice Auth",
                "email", registerEmail,
                "password", "Secret@123");

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(registerBody)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.user.email").value(registerEmail))
                .andExpect(jsonPath("$.user.roleName").value("USER"))
                .andExpect(jsonPath("$.user.password").doesNotExist())
                .andExpect(content().string(not(containsString("Secret@123"))));

        User stored = userRepository.findByEmail(registerEmail).orElseThrow();
        assertTrue(passwordEncoder.matches("Secret@123", stored.getPassword()));

        // Duplicate email should return 409 Conflict
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(registerBody)))
                .andExpect(status().isConflict());

        // Invalid password should return 401 Unauthorized
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", registerEmail,
                                "password", "WrongPassword"))))
                .andExpect(status().isUnauthorized());

        String userToken = loginAndGetToken(registerEmail, "Secret@123");
        String adminToken = loginAndGetToken("admin@example.com", "Admin@1234");
        String superAdminToken = loginAndGetToken("superadmin@example.com", "SuperAdmin@1234");

        // Unauthenticated request to protected resource -> 401
        mockMvc.perform(get("/api/addresses"))
                .andExpect(status().isUnauthorized());

        // USER can view own profile
        mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(registerEmail))
                .andExpect(jsonPath("$.password").doesNotExist());

        // USER cannot access admin APIs -> 403 Forbidden
        mockMvc.perform(post("/api/categories")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("name", "ForbiddenCat"))))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/users")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/inventory")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isForbidden());

        // ADMIN can view users & create categories, but cannot create/delete users (SUPER_ADMIN only)
        mockMvc.perform(get("/api/users")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        Long userRoleId = roleRepository.findByName("USER").orElseThrow().getId();
        mockMvc.perform(post("/api/users")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Blocked By Admin",
                                "email", "blocked@example.com",
                                "password", "Password@123",
                                "roleId", userRoleId))))
                .andExpect(status().isForbidden());

        // SUPER_ADMIN can create and delete users
        MvcResult createdUserResult = mockMvc.perform(post("/api/users")
                        .header("Authorization", "Bearer " + superAdminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Created By SuperAdmin",
                                "email", "created.sa@example.com",
                                "password", "Password@123",
                                "roleId", userRoleId))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.email").value("created.sa@example.com"))
                .andExpect(jsonPath("$.password").doesNotExist())
                .andReturn();

        long createdUserId = objectMapper.readTree(createdUserResult.getResponse().getContentAsString()).get("id").asLong();
        mockMvc.perform(delete("/api/users/" + createdUserId)
                        .header("Authorization", "Bearer " + superAdminToken))
                .andExpect(status().isNoContent());
    }

    @Test
    void validationErrorsReturn400WithFieldDetails() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "",
                                "email", "not-an-email",
                                "password", "short"))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.validationErrors.name").exists())
                .andExpect(jsonPath("$.validationErrors.email").exists())
                .andExpect(jsonPath("$.validationErrors.password").exists());
    }

    @Test
    void unsupportedMediaTypeAndMethodReturnProper4xxInsteadOf500() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                        .content("{\"email\":\"admin@example.com\",\"password\":\"Admin@1234\"}"))
                .andExpect(status().isUnsupportedMediaType())
                .andExpect(jsonPath("$.status").value(415))
                .andExpect(jsonPath("$.message").value(containsString("application/json")));

        mockMvc.perform(get("/api/auth/login"))
                .andExpect(status().isMethodNotAllowed())
                .andExpect(jsonPath("$.status").value(405));
    }

    private String loginAndGetToken(String email, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email,
                                "password", password))))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        return json.get("token").asText();
    }
}
