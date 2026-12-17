import { BadRequestException, Body, Controller, Get, HttpCode, Post, ValidationPipe } from "@nestjs/common";
import { IsNotEmpty, IsString } from "class-validator";
import { AuthService, type AuthUser } from "./auth.service.js";
import { Can, CurrentUser, Public } from "./decorators.js";

export class LoginDto {
  @IsString()
  @IsNotEmpty()
  email: string;

  @IsString()
  @IsNotEmpty()
  password: string;
}

@Controller("auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post("login")
  @HttpCode(200)
  login(
    @Body(
      new ValidationPipe({
        whitelist: true,
        exceptionFactory: () => new BadRequestException("email and password are required"),
      })
    )
    body: LoginDto
  ) {
    return this.auth.login(body.email, body.password);
  }

  @Can("profile", "read", { own: true })
  @Get("me")
  me(@CurrentUser() user: AuthUser) {
    return user;
  }
}
