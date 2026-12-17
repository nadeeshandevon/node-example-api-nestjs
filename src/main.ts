import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { ConfigService } from "@nestjs/config";
import { AppModule } from "./app.module.js";
import { configureApp } from "./app.setup.js";

const app = await NestFactory.create(AppModule);
configureApp(app);

const port = Number(app.get(ConfigService).get("PORT") ?? 3001);
await app.listen(port);
console.log(`Customer API (NestJS) listening on port ${port}`);
