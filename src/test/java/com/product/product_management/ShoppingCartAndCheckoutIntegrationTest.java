package com.product.product_management;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import com.product.product_management.entity.Inventory;
import com.product.product_management.repository.InventoryRepository;
import com.product.product_management.repository.OrderRepository;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ShoppingCartAndCheckoutIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private InventoryRepository inventoryRepository;

    @Autowired
    private OrderRepository orderRepository;

    @Test
    void fullCartAddressCheckoutAndInventoryRollbackWorkflow() throws Exception {
        String adminToken = loginAndGetToken("admin@example.com", "Admin@1234");
        String userAToken = registerAndGetToken("Buyer One", "buyer1@example.com", "Buyer@1234");
        String userBToken = registerAndGetToken("Buyer Two", "buyer2@example.com", "Buyer@1234");

        // 1. Admin creates category and products
        long categoryId = extractId(mockMvc.perform(post("/api/categories")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Gaming Gear",
                                "description", "Gadgets and devices"))))
                .andExpect(status().isCreated())
                .andReturn());

        long laptopId = extractId(mockMvc.perform(post("/api/products")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Laptop",
                                "description", "Pro laptop",
                                "price", new BigDecimal("1000.00"),
                                "categoryId", categoryId,
                                "quantity", 5))))
                .andExpect(status().isCreated())
                .andReturn());

        long mouseId = extractId(mockMvc.perform(post("/api/products")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Wireless Mouse",
                                "description", "Ergonomic mouse",
                                "price", new BigDecimal("50.00"),
                                "categoryId", categoryId,
                                "quantity", 2))))
                .andExpect(status().isCreated())
                .andReturn());

        long disabledProductId = extractId(mockMvc.perform(post("/api/products")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Discontinued Keyboard",
                                "description", "Old model",
                                "price", new BigDecimal("80.00"),
                                "categoryId", categoryId,
                                "quantity", 3,
                                "enabled", false))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.enabled").value(false))
                .andReturn());

        // Prevent duplicate inventory for existing product
        mockMvc.perform(post("/api/inventory")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "productId", laptopId,
                                "quantity", 10))))
                .andExpect(status().isConflict());

        // Normal user cannot view disabled product
        mockMvc.perform(get("/api/products/" + disabledProductId)
                        .header("Authorization", "Bearer " + userAToken))
                .andExpect(status().isNotFound());

        // Normal user cannot add disabled product to cart
        mockMvc.perform(post("/api/cart-items")
                        .header("Authorization", "Bearer " + userAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "productId", disabledProductId,
                                "quantity", 1))))
                .andExpect(status().isBadRequest());

        // 2. Cart creation & duplicate cart prevention
        mockMvc.perform(get("/api/carts/my")
                        .header("Authorization", "Bearer " + userAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalAmount").value(0));

        mockMvc.perform(post("/api/carts")
                        .header("Authorization", "Bearer " + userAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isConflict());

        // 3. Add, update, remove cart items
        long laptopCartItemId = extractId(mockMvc.perform(post("/api/cart-items")
                        .header("Authorization", "Bearer " + userAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "productId", laptopId,
                                "quantity", 1))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.subtotal").value(1000.00))
                .andReturn());

        // Adding same product again increments quantity
        mockMvc.perform(post("/api/cart-items")
                        .header("Authorization", "Bearer " + userAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "productId", laptopId,
                                "quantity", 1))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.quantity").value(2))
                .andExpect(jsonPath("$.subtotal").value(2000.00));

        long mouseCartItemId = extractId(mockMvc.perform(post("/api/cart-items")
                        .header("Authorization", "Bearer " + userAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "productId", mouseId,
                                "quantity", 1))))
                .andExpect(status().isCreated())
                .andReturn());

        // Update mouse quantity to 2
        mockMvc.perform(patch("/api/cart-items/" + mouseCartItemId)
                        .header("Authorization", "Bearer " + userAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("quantity", 2))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.quantity").value(2))
                .andExpect(jsonPath("$.subtotal").value(100.00));

        // Verify cart total = 2 * 1000 + 2 * 50 = 2100.00
        mockMvc.perform(get("/api/carts/my")
                        .header("Authorization", "Bearer " + userAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalAmount").value(2100.00));

        // 4. Address management & user isolation
        long addressAId = extractId(mockMvc.perform(post("/api/addresses")
                        .header("Authorization", "Bearer " + userAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "street", "123 Main St",
                                "city", "Bengaluru",
                                "state", "Karnataka",
                                "pincode", "560001"))))
                .andExpect(status().isCreated())
                .andReturn());

        // User B cannot access User A's address or cart item
        mockMvc.perform(get("/api/addresses/" + addressAId)
                        .header("Authorization", "Bearer " + userBToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(delete("/api/cart-items/" + laptopCartItemId)
                        .header("Authorization", "Bearer " + userBToken))
                .andExpect(status().isForbidden());

        // 5. Stock failure during checkout must roll back completely (no partial order or inventory deduction)
        long ordersBeforeFailedCheckout = orderRepository.count();

        // Admin temporarily lowers mouse inventory to 1 while User A has 2 in cart
        mockMvc.perform(patch("/api/inventory/product/" + mouseId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("quantity", 1))))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/orders/checkout")
                        .header("Authorization", "Bearer " + userAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("addressId", addressAId))))
                .andExpect(status().isConflict());

        // Verify laptop stock was NOT reduced and no order was created
        Inventory laptopInvAfterFail = inventoryRepository.findByProductId(laptopId).orElseThrow();
        assertEquals(5, laptopInvAfterFail.getQuantity());
        assertEquals(ordersBeforeFailedCheckout, orderRepository.count());

        // 6. Restore mouse stock to 2 and place order successfully
        mockMvc.perform(patch("/api/inventory/product/" + mouseId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("quantity", 2))))
                .andExpect(status().isOk());

        long orderId = extractId(mockMvc.perform(post("/api/orders/checkout")
                        .header("Authorization", "Bearer " + userAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("addressId", addressAId))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PLACED"))
                .andExpect(jsonPath("$.totalAmount").value(2100.00))
                .andExpect(jsonPath("$.items.length()").value(2))
                .andReturn());

        // Verify inventory reduced after order placement: laptop 5->3, mouse 2->0
        assertEquals(3, inventoryRepository.findByProductId(laptopId).orElseThrow().getQuantity());
        assertEquals(0, inventoryRepository.findByProductId(mouseId).orElseThrow().getQuantity());

        // Verify cart was cleared
        mockMvc.perform(get("/api/carts/my")
                        .header("Authorization", "Bearer " + userAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(0))
                .andExpect(jsonPath("$.totalAmount").value(0));

        // User B cannot view User A's order
        mockMvc.perform(get("/api/orders/" + orderId)
                        .header("Authorization", "Bearer " + userBToken))
                .andExpect(status().isForbidden());

        // User A cancels order -> inventory is restored
        mockMvc.perform(post("/api/orders/" + orderId + "/cancel")
                        .header("Authorization", "Bearer " + userAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"));

        assertEquals(5, inventoryRepository.findByProductId(laptopId).orElseThrow().getQuantity());
        assertEquals(2, inventoryRepository.findByProductId(mouseId).orElseThrow().getQuantity());

        // Verify order history and role-based order access
        mockMvc.perform(get("/api/orders/my")
                        .header("Authorization", "Bearer " + userAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1));

        mockMvc.perform(get("/api/orders")
                        .header("Authorization", "Bearer " + userBToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));

        mockMvc.perform(get("/api/orders")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1));

        // Verify cart item removal and clear cart
        long tempItemId = extractId(mockMvc.perform(post("/api/cart-items")
                        .header("Authorization", "Bearer " + userAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "productId", laptopId,
                                "quantity", 1))))
                .andExpect(status().isCreated())
                .andReturn());

        mockMvc.perform(delete("/api/cart-items/" + tempItemId)
                        .header("Authorization", "Bearer " + userAToken))
                .andExpect(status().isNoContent());

        mockMvc.perform(post("/api/cart-items")
                        .header("Authorization", "Bearer " + userAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "productId", mouseId,
                                "quantity", 1))))
                .andExpect(status().isCreated());

        mockMvc.perform(delete("/api/carts/my/clear")
                        .header("Authorization", "Bearer " + userAToken))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/carts/my")
                        .header("Authorization", "Bearer " + userAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(0));

        // Re-enable and clean up disabled product status update check
        mockMvc.perform(patch("/api/products/" + disabledProductId + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("enabled", true))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.enabled").value(true));

        // Remove unused put import warning check: update address works
        mockMvc.perform(put("/api/addresses/" + addressAId)
                        .header("Authorization", "Bearer " + userAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "street", "456 Park Ave",
                                "city", "Bengaluru",
                                "state", "Karnataka",
                                "pincode", "560002"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.street").value("456 Park Ave"));
    }

    private String registerAndGetToken(String name, String email, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", name,
                                "email", email,
                                "password", password))))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        return json.get("token").asText();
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

    private long extractId(MvcResult result) throws Exception {
        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        return json.get("id").asLong();
    }
}
