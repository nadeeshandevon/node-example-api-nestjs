import { INestApplication } from "@nestjs/common";
import morgan from "morgan";
import { ErrorFilter } from "./common/error.filter.js";

export const configureApp = (app: INestApplication): void => {
  app.enableCors();
  app.use(morgan("dev"));
  app.useGlobalFilters(new ErrorFilter());
  app.enableShutdownHooks();
};
