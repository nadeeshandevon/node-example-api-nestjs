import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { AuthService } from "./auth.service.js";
import { PERMISSION_KEY, PUBLIC_KEY, RequiredPermission } from "./decorators.js";

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly auth: AuthService
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const targets = [ctx.getHandler(), ctx.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(PUBLIC_KEY, targets)) return true;

    const req = ctx.switchToHttp().getRequest();
    const [type, token] = (req.headers.authorization ?? "").split(" ");
    if (type?.toLowerCase() !== "bearer" || !token) {
      throw new UnauthorizedException("Authentication required");
    }
    const user = await this.auth.authenticate(token);
    req.user = user;

    // Deny by default: a route that declares no permission is not reachable
    const need = this.reflector.getAllAndOverride<RequiredPermission>(PERMISSION_KEY, targets);
    if (!need) throw new ForbiddenException("Forbidden");

    const has = (scope: string) =>
      user.permissions.includes(`${need.resource}:${need.action}:${scope}`);
    if (has("any")) req.access = { scope: "any" };
    else if (need.own && user.customerId && has("own")) {
      req.access = { scope: "own", customerId: user.customerId };
    } else throw new ForbiddenException("Forbidden");
    return true;
  }
}
