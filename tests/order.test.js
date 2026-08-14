"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const supertest_1 = __importDefault(require("supertest"));
const server_1 = __importDefault(require("../src/server"));
describe("Order API", () => {
    test("Seller A creates a product", async () => {
        const response = await (0, supertest_1.default)(server_1.default)
            .post("/api/products")
            .set("Authorization", `Bearer ${process.env.SELLER_TOKEN}`)
            .send({
            store_id: process.env.STORE_ID,
            name: "Test Product",
            description: "Automated test product",
            category: "Test",
            price: 100,
            quantity: 10
        });
        expect(response.status).toBe(201);
        expect(response.body.message).toBe("Product created successfully");
        expect(response.body.product).toBeDefined();
    });
    test("Seller B cannot modify Seller A product", async () => {
        const productResponse = await (0, supertest_1.default)(server_1.default)
            .post("/api/products")
            .set("Authorization", `Bearer ${process.env.SELLER_TOKEN}`)
            .send({
            store_id: process.env.STORE_ID,
            name: `Ownership Product ${Date.now()}`,
            description: "Ownership test product",
            category: "Test",
            price: 100,
            quantity: 10
        });
        expect(productResponse.status).toBe(201);
        const productId = productResponse.body.product.id;
        const response = await (0, supertest_1.default)(server_1.default)
            .patch(`/api/products/${productId}`)
            .set("Authorization", `Bearer ${process.env.SELLER_B_TOKEN}`)
            .send({
            name: "Hacked Product"
        });
        expect([403, 404]).toContain(response.status);
    });
    test("Customer can order available product", async () => {
        const productResponse = await (0, supertest_1.default)(server_1.default)
            .post("/api/products")
            .set("Authorization", `Bearer ${process.env.SELLER_TOKEN}`)
            .send({
            store_id: process.env.STORE_ID,
            name: `Order Product ${Date.now()}`,
            description: "Order test product",
            category: "Test",
            price: 100,
            quantity: 10
        });
        expect(productResponse.status).toBe(201);
        const productId = productResponse.body.product.id;
        const response = await (0, supertest_1.default)(server_1.default)
            .post("/api/orders")
            .set("Authorization", `Bearer ${process.env.CUSTOMER_TOKEN}`)
            .send({
            idempotency_key: `test-order-${Date.now()}`,
            items: [
                {
                    product_id: productId,
                    quantity: 1
                }
            ]
        });
        expect(response.status).toBe(201);
        expect(response.body.message).toBe("Order placed successfully");
    });
    test("Customer cannot order more than available stock", async () => {
        const productResponse = await (0, supertest_1.default)(server_1.default)
            .post("/api/products")
            .set("Authorization", `Bearer ${process.env.SELLER_TOKEN}`)
            .send({
            store_id: process.env.STORE_ID,
            name: `Stock Product ${Date.now()}`,
            description: "Stock test product",
            category: "Test",
            price: 100,
            quantity: 5
        });
        expect(productResponse.status).toBe(201);
        const productId = productResponse.body.product.id;
        const response = await (0, supertest_1.default)(server_1.default)
            .post("/api/orders")
            .set("Authorization", `Bearer ${process.env.CUSTOMER_TOKEN}`)
            .send({
            idempotency_key: `stock-test-${Date.now()}`,
            items: [
                {
                    product_id: productId,
                    quantity: 9999
                }
            ]
        });
        expect(response.status).toBe(409);
    });
    test("Two simultaneous orders for last stock", async () => {
        const productResponse = await (0, supertest_1.default)(server_1.default)
            .post("/api/products")
            .set("Authorization", `Bearer ${process.env.SELLER_TOKEN}`)
            .send({
            store_id: process.env.STORE_ID,
            name: `Concurrency Product ${Date.now()}`,
            description: "Concurrency test product",
            category: "Test",
            price: 100,
            quantity: 1
        });
        expect(productResponse.status).toBe(201);
        const productId = productResponse.body.product.id;
        const key1 = `concurrent-1-${Date.now()}`;
        const key2 = `concurrent-2-${Date.now()}`;
        const request1 = (0, supertest_1.default)(server_1.default)
            .post("/api/orders")
            .set("Authorization", `Bearer ${process.env.CUSTOMER_TOKEN}`)
            .send({
            idempotency_key: key1,
            items: [
                {
                    product_id: productId,
                    quantity: 1
                }
            ]
        });
        const request2 = (0, supertest_1.default)(server_1.default)
            .post("/api/orders")
            .set("Authorization", `Bearer ${process.env.CUSTOMER_TOKEN}`)
            .send({
            idempotency_key: key2,
            items: [
                {
                    product_id: productId,
                    quantity: 1
                }
            ]
        });
        const [response1, response2] = await Promise.all([
            request1,
            request2
        ]);
        const statuses = [
            response1.status,
            response2.status
        ].sort((a, b) => a - b);
        expect(statuses).toEqual([201, 409]);
    });
});
//# sourceMappingURL=order.test.js.map