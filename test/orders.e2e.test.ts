import "reflect-metadata";
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { INestApplication } from "@nestjs/common";
import { getConnectionToken } from "@nestjs/mongoose";
import { Test } from "@nestjs/testing";
import { MongoMemoryServer } from "mongodb-memory-server";
import { Connection } from "mongoose";
import request from "supertest";
import { configureApp } from "../src/app.setup.js";
import { seed } from "../src/seed/seed.js";

describe("Products, orders and authorization", () => {
  let mongo: MongoMemoryServer;
  let app: INestApplication;
  let db: Connection;
  let admin: string, customer: string;
  let customerId: string, otherId: string, productId: string, ownOrder: string, otherOrder: string;

  type Method = "get" | "post" | "put" | "patch" | "delete";
  const call = (token: string, method: Method, url: string, body?: object) => {
    const req = request(app.getHttpServer())[method](url).set("Authorization", `Bearer ${token}`);
    return body ? req.send(body) : req;
  };
  const login = async (email: string, password: string) =>
    (await request(app.getHttpServer()).post("/auth/login").send({ email, password }).expect(200))
      .body.accessToken as string;
  const items = (quantity = 2) => [{ productId, quantity }];

  before(async () => {
    mongo = await MongoMemoryServer.create({ binary: { version: "6.0.14" } });
    process.env.MONGO_URI = mongo.getUri();
    process.env.JWT_SECRET = "test-secret";
    const { AppModule } = await import("../src/app.module.js");
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    configureApp(app);
    await app.init();
    db = app.get(getConnectionToken());
    await Promise.all(Object.values(db.models).map((m) => m.init()));
    await seed(app, { admin: "admin-pass", customer: "customer-pass" });
    admin = await login("admin@example.com", "admin-pass");
    customer = await login("customer@example.com", "customer-pass");
    customerId = (await call(customer, "get", "/auth/me").expect(200)).body.customerId;
    otherId = (await call(admin, "post", "/customers", {
      firstName: "Other", lastName: "Person", email: "other@example.com",
    }).expect(201)).body.id;
  });

  after(async () => {
    await app?.close();
    await mongo?.stop();
  });

  it("seeding is idempotent", async () => {
    const again = await seed(app, { admin: "x", customer: "y" });
    assert.ok(again.every((user) => !user.created));
  });

  it("rejects missing tokens, bad tokens and bad credentials", async () => {
    await request(app.getHttpServer()).get("/orders").expect(401);
    await call("garbage", "get", "/orders").expect(401);
    const http = request(app.getHttpServer());
    await http.post("/auth/login").send({ email: "admin@example.com", password: "no" }).expect(401);
    await http.post("/auth/login").send({ email: { $ne: null }, password: "no" }).expect(400);
  });

  it("manages products as admin only", async () => {
    const body = { name: "Mug", sku: "MUG-1", priceCents: 1250 };
    await call(customer, "post", "/products", body).expect(403);
    productId = (await call(admin, "post", "/products", body).expect(201)).body.id;
    await call(admin, "post", "/products", body).expect(409);
    await call(admin, "post", "/products", { ...body, sku: "BAD", priceCents: -1 }).expect(400);
    await call(customer, "get", `/products/${productId}`).expect(200);
    await call(customer, "patch", `/products/${productId}`, { priceCents: 1 }).expect(403);
    await call(customer, "delete", `/products/${productId}`).expect(403);
  });

  it("lets a customer order for themselves, priced by the server", async () => {
    const res = await call(customer, "post", "/orders", {
      items: [{ productId, quantity: 2, unitPriceCents: 1 }], status: "completed", totalCents: 1,
    }).expect(201);
    ownOrder = res.body.id;
    assert.deepEqual(res.body, {
      id: ownOrder, customerId, status: "pending", totalCents: 2500,
      items: [{ productId, name: "Mug", unitPriceCents: 1250, quantity: 2 }],
    });
    await call(customer, "post", "/orders", { customerId: otherId, items: items() }).expect(403);
  });

  it("validates orders", async () => {
    for (const body of [
      { items: items() },
      { customerId: "nope", items: items() },
      { customerId, items: [] },
      { customerId, items: items(0) },
      { customerId, items: [{ productId: "nope", quantity: 1 }] },
    ]) await call(admin, "post", "/orders", body).expect(400);
  });

  it("isolates orders and customers by owner", async () => {
    otherOrder = (await call(admin, "post", "/orders", { customerId: otherId, items: items() })
      .expect(201)).body.id;
    const mine = await call(customer, "get", "/orders").expect(200);
    assert.deepEqual(mine.body.map((o: { id: string }) => o.id), [ownOrder]);
    await call(customer, "get", `/orders/${otherOrder}`).expect(404);
    assert.equal((await call(admin, "get", "/orders").expect(200)).body.length, 2);
    const people = await call(customer, "get", "/customers").expect(200);
    assert.deepEqual(people.body.map((c: { id: string }) => c.id), [customerId]);
    await call(customer, "get", `/customers/${otherId}`).expect(404);
    await call(customer, "put", `/customers/${otherId}`, { firstName: "pwn" }).expect(404);
    await call(customer, "delete", `/customers/${customerId}`).expect(403);
  });

  it("keeps the ordered price when the product changes", async () => {
    await call(admin, "patch", `/products/${productId}`, { priceCents: 9999 }).expect(200);
    assert.equal((await call(admin, "get", `/orders/${ownOrder}`).expect(200)).body.totalCents, 2500);
  });

  it("enforces the status flow", async () => {
    const url = `/orders/${ownOrder}`;
    await call(admin, "patch", url, { status: "completed" }).expect(409);
    await call(admin, "patch", url, { status: "confirmed" }).expect(200);
    await call(admin, "patch", url, { items: items(5) }).expect(409);
    await call(admin, "patch", url, { status: "completed" }).expect(200);
  });

  it("does not sell inactive products", async () => {
    await call(admin, "patch", `/products/${productId}`, { active: false }).expect(200);
    await call(customer, "post", "/orders", { items: items() }).expect(400);
  });

  it("applies role changes from the database immediately", async () => {
    const roles = db.collection("roles");
    const url = `/orders/${otherOrder}`;
    await call(customer, "delete", url).expect(403);
    await roles.updateOne({ name: "customer" }, { $push: { permissions: "orders:delete:own" } as never });
    await call(customer, "delete", url).expect(404);
    await roles.updateOne({ name: "customer" }, { $push: { permissions: "orders:delete:any" } as never });
    await call(customer, "delete", url).expect(204);
    await roles.updateOne({ name: "customer" }, { $set: { permissions: [] } });
    await call(customer, "get", "/orders").expect(403);
  });

  it("does not accept an own grant on a route with no ownership check", async () => {
    await db.collection("roles").updateOne({ name: "customer" }, { $set: { permissions: ["products:create:own"] } });
    await call(customer, "post", "/products", { name: "x", sku: "x", priceCents: 1 }).expect(403);
  });
});
