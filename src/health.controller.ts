import { Controller, Get } from "@nestjs/common";
import { Public } from "./shared/auth/index.js";

@Public()
@Controller("health")
export class HealthController {
  @Get()
  check() {
    return { status: "ok" };
  }
}
