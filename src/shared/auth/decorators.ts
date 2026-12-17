import { createParamDecorator, ExecutionContext, SetMetadata } from "@nestjs/common";

export const PUBLIC_KEY = "auth:public";
export const PERMISSION_KEY = "auth:permission";

export interface RequiredPermission {
  resource: string;
  action: string;
  own: boolean;
}

/** What the handler is allowed to touch, as resolved from the caller's role. */
export type Access = { scope: "any" } | { scope: "own"; customerId: string };

export const Public = () => SetMetadata(PUBLIC_KEY, true);

/**
 * Declares the permission a route needs. Pass { own: true } only if the handler
 * restricts data using @CurrentAccess(); otherwise only an ":any" grant is accepted.
 */
export const Can = (resource: string, action: string, options: { own?: boolean } = {}) =>
  SetMetadata(PERMISSION_KEY, { resource, action, own: options.own ?? false });

export const CurrentAccess = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): Access => ctx.switchToHttp().getRequest().access
);

export const CurrentUser = createParamDecorator(
  (_: unknown, ctx: ExecutionContext) => ctx.switchToHttp().getRequest().user
);
