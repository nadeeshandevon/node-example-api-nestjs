import "reflect-metadata";
import { randomBytes } from "node:crypto";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "../app.module.js";
import { seed } from "./seed.js";

const app = await NestFactory.createApplicationContext(AppModule, { logger: ["error"] });
try {
  const password = (key: string) => process.env[key] || randomBytes(12).toString("base64url");
  const passwords = {
    admin: password("SEED_ADMIN_PASSWORD"),
    customer: password("SEED_CUSTOMER_PASSWORD"),
  };
  for (const user of await seed(app, passwords)) {
    console.log(
      user.created
        ? `created ${user.email}  password: ${user.password}`
        : `${user.email} already exists, left unchanged`
    );
  }
} finally {
  await app.close();
}
