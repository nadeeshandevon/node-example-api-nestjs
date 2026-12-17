import "reflect-metadata";
import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";
import { INestApplication } from "@nestjs/common";
import { getModelToken } from "@nestjs/mongoose";
import { Test } from "@nestjs/testing";
import { MongoMemoryServer } from "mongodb-memory-server";
import { Model } from "mongoose";
import request from "supertest";
import { configureApp } from "../src/app.setup.js";
import { Customer } from "../src/customers/customer.schema.js";
import { seed } from "../src/seed/seed.js";

const jane = { firstName: "Jane", lastName: "Doe", email: "jane@example.com", phone: "123" };

describe("Customers API", () => {
  let mongo: MongoMemoryServer;
  let app: INestApplication;
  let model: Model<Customer>;
  let token: string;
  const api = () =>
    request.agent(app.getHttpServer()).set("Authorization", `Bearer ${token}`);
  const createJane = async () => (await api().post("/customers").send(jane).expect(201)).body;

  before(async () => {
    mongo = await MongoMemoryServer.create({ binary: { version: "6.0.14" } });
    // Set before loading AppModule so tests never touch the real database
    process.env.MONGO_URI = mongo.getUri();
    process.env.JWT_SECRET = "test-secret";
    const { AppModule } = await import("../src/app.module.js");
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    configureApp(app);
    await app.init();
    model = app.get(getModelToken(Customer.name));
    await model.init();
    await seed(app, { admin: "admin-pass", customer: "customer-pass" });
    const login = await request(app.getHttpServer())
      .post("/auth/login")
      .send({ email: "admin@example.com", password: "admin-pass" })
      .expect(200);
    token = login.body.accessToken;
  });

  after(async () => {
    await app?.close();
    await mongo?.stop();
  });

  beforeEach(async () => {
    await model.deleteMany({});
  });

  it("reports health and unknown routes", async () => {
    assert.deepEqual((await request(app.getHttpServer()).get("/health").expect(200)).body, { status: "ok" });
    assert.deepEqual((await request(app.getHttpServer()).get("/nope").expect(404)).body, { message: "Not found" });
  });

  it("creates, fetches, lists and deletes", async () => {
    const created = await createJane();
    assert.match(created.id, /^[0-9a-f]{8}$/);
    assert.deepEqual(created, { id: created.id, ...jane });
    assert.deepEqual((await api().get(`/customers/${created.id}`).expect(200)).body, created);
    assert.deepEqual((await api().get("/customers").expect(200)).body, [created]);
    await api().delete(`/customers/${created.id}`).expect(204);
    await api().get(`/customers/${created.id}`).expect(404);
  });

  it("updates only the fields sent and can clear phone", async () => {
    const created = await createJane();
    const url = `/customers/${created.id}`;
    const renamed = await api().put(url).send({ firstName: "June" }).expect(200);
    assert.deepEqual(renamed.body, { ...created, firstName: "June" });
    const cleared = await api().put(url).send({ phone: "" }).expect(200);
    assert.equal(cleared.body.phone, "");
  });

  it("rejects missing, blank and malformed input", async () => {
    const missing = await api().post("/customers").send({ firstName: "A" }).expect(400);
    assert.deepEqual(missing.body, { message: "firstName, lastName and email are required" });
    const created = await createJane();
    for (const field of ["firstName", "lastName", "email"]) {
      for (const value of ["", "   ", null, 5]) {
        await api().put(`/customers/${created.id}`).send({ [field]: value }).expect(400);
      }
    }
    await api().post("/customers").set("Content-Type", "application/json").send("{bad").expect(400);
    assert.deepEqual((await api().get(`/customers/${created.id}`).expect(200)).body, created);
  });

  it("returns 409 for duplicate email", async () => {
    await createJane();
    await api().post("/customers").send(jane).expect(409);
    const other = await api()
      .post("/customers")
      .send({ ...jane, email: "other@example.com" })
      .expect(201);
    await api().put(`/customers/${other.body.id}`).send({ email: jane.email }).expect(409);
  });

  it("returns 404 for a missing customer", async () => {
    await api().get("/customers/nope").expect(404);
    await api().put("/customers/nope").send({ firstName: "x" }).expect(404);
    await api().delete("/customers/nope").expect(404);
  });
});
