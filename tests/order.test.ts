import request from "supertest";
import app from "../src/server";

const customerToken = process.env.CUSTOMER_TOKEN!;
const sellerToken = process.env.SELLER_TOKEN!;
const sellerBToken = process.env.SELLER_B_TOKEN!;

describe("Order API", () => {
  test("Seller A creates a product", async () => {
    const storeResponse = await request(app)
      .get("/api/stores")
      .set("Authorization", `Bearer ${sellerToken}`);

    expect(storeResponse.status).toBe(200);

    const storeId =
      storeResponse.body.store?.id ||
      storeResponse.body.stores?.[0]?.id;

    expect(storeId).toBeDefined();

    const response = await request(app)
      .post("/api/products")
      .set("Authorization", `Bearer ${sellerToken}`)
      .send({
        store_id: storeId,
        name: `Test Product ${Date.now()}`,
        description: "Automated test product",
        category: "Test",
        price: 100,
        quantity: 10,
      });

    expect(response.status).toBe(201);
    expect(response.body.message).toBe(
      "Product created successfully"
    );
    expect(response.body.product).toBeDefined();
  });

  test("Seller B cannot modify Seller A product", async () => {
    const storeResponse = await request(app)
      .get("/api/stores")
      .set("Authorization", `Bearer ${sellerToken}`);

    expect(storeResponse.status).toBe(200);

    const storeId =
      storeResponse.body.store?.id ||
      storeResponse.body.stores?.[0]?.id;

    expect(storeId).toBeDefined();

    const productResponse = await request(app)
      .post("/api/products")
      .set("Authorization", `Bearer ${sellerToken}`)
      .send({
        store_id: storeId,
        name: `Ownership Product ${Date.now()}`,
        description: "Ownership test product",
        category: "Test",
        price: 100,
        quantity: 10,
      });

    expect(productResponse.status).toBe(201);

    const productId = productResponse.body.product.id;

    const response = await request(app)
      .patch(`/api/products/${productId}`)
      .set("Authorization", `Bearer ${sellerBToken}`)
      .send({
        name: "Hacked Product",
      });

    expect([403, 404]).toContain(response.status);
  });

  test("Customer can order available product", async () => {
    const storeResponse = await request(app)
      .get("/api/stores")
      .set("Authorization", `Bearer ${sellerToken}`);

    expect(storeResponse.status).toBe(200);

    const storeId =
      storeResponse.body.store?.id ||
      storeResponse.body.stores?.[0]?.id;

    expect(storeId).toBeDefined();

    const productResponse = await request(app)
      .post("/api/products")
      .set("Authorization", `Bearer ${sellerToken}`)
      .send({
        store_id: storeId,
        name: `Order Product ${Date.now()}`,
        description: "Order test product",
        category: "Test",
        price: 100,
        quantity: 10,
      });

    expect(productResponse.status).toBe(201);

    const productId = productResponse.body.product.id;

    const response = await request(app)
      .post("/api/orders")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({
        idempotency_key: `test-order-${Date.now()}`,
        items: [
          {
            product_id: productId,
            quantity: 1,
          },
        ],
      });

    expect(response.status).toBe(201);
    expect(response.body.message).toBe(
      "Order placed successfully"
    );
  });

  test("Customer cannot order more than available stock", async () => {
    const storeResponse = await request(app)
      .get("/api/stores")
      .set("Authorization", `Bearer ${sellerToken}`);

    expect(storeResponse.status).toBe(200);

    const storeId =
      storeResponse.body.store?.id ||
      storeResponse.body.stores?.[0]?.id;

    expect(storeId).toBeDefined();

    const productResponse = await request(app)
      .post("/api/products")
      .set("Authorization", `Bearer ${sellerToken}`)
      .send({
        store_id: storeId,
        name: `Stock Product ${Date.now()}`,
        description: "Stock test product",
        category: "Test",
        price: 100,
        quantity: 5,
      });

    expect(productResponse.status).toBe(201);

    const productId = productResponse.body.product.id;

    const response = await request(app)
      .post("/api/orders")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({
        idempotency_key: `stock-test-${Date.now()}`,
        items: [
          {
            product_id: productId,
            quantity: 9999,
          },
        ],
      });

    expect(response.status).toBe(409);
  });

  test("Two simultaneous orders for last stock", async () => {
    const storeResponse = await request(app)
      .get("/api/stores")
      .set("Authorization", `Bearer ${sellerToken}`);

    expect(storeResponse.status).toBe(200);

    const storeId =
      storeResponse.body.store?.id ||
      storeResponse.body.stores?.[0]?.id;

    expect(storeId).toBeDefined();

    const productResponse = await request(app)
      .post("/api/products")
      .set("Authorization", `Bearer ${sellerToken}`)
      .send({
        store_id: storeId,
        name: `Concurrency Product ${Date.now()}`,
        description: "Concurrency test product",
        category: "Test",
        price: 100,
        quantity: 1,
      });

    expect(productResponse.status).toBe(201);

    const productId = productResponse.body.product.id;

    const request1 = request(app)
      .post("/api/orders")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({
        idempotency_key: `concurrent-1-${Date.now()}`,
        items: [
          {
            product_id: productId,
            quantity: 1,
          },
        ],
      });

    const request2 = request(app)
      .post("/api/orders")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({
        idempotency_key: `concurrent-2-${Date.now()}`,
        items: [
          {
            product_id: productId,
            quantity: 1,
          },
        ],
      });

    const [response1, response2] = await Promise.all([
      request1,
      request2,
    ]);

    const statuses = [
      response1.status,
      response2.status,
    ].sort((a, b) => a - b);

    expect(statuses).toEqual([201, 409]);
  });
});