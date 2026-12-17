import { Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { Role, User } from "./auth.schemas.js";
import { hashPassword, verifyPassword } from "./password.js";

export interface AuthUser {
  id: string;
  email: string;
  role: string;
  customerId?: string;
  permissions: string[];
}

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name) private readonly users: Model<User>,
    @InjectModel(Role.name) private readonly roles: Model<Role>,
    private readonly jwt: JwtService
  ) {}

  async login(email: string, password: string) {
    const user = await this.users
      .findOne({ email: email.trim().toLowerCase() })
      .select("+passwordHash")
      .lean()
      .exec();
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      throw new UnauthorizedException("Invalid email or password");
    }
    return { accessToken: await this.jwt.signAsync({ sub: String(user._id) }) };
  }

  // User and role are read on every request, so changes in the DB apply immediately
  async authenticate(token: string): Promise<AuthUser> {
    const { sub } = await this.jwt.verifyAsync<{ sub: string }>(token).catch(() => {
      throw new UnauthorizedException("Invalid or expired token");
    });
    const user = await this.users.findById(sub).lean().exec();
    if (!user) throw new UnauthorizedException("Invalid or expired token");
    const role = await this.roles.findOne({ name: user.role }).lean().exec();
    return {
      id: sub,
      email: user.email,
      role: user.role,
      customerId: user.customerId,
      permissions: role?.permissions ?? [],
    };
  }

  /** Creates the role if missing. An existing role is left as is. */
  async ensureRole(name: string, permissions: string[]): Promise<void> {
    await this.roles.updateOne({ name }, { $setOnInsert: { permissions } }, { upsert: true });
  }

  /** Creates the user if missing. Returns false if it already existed. */
  async ensureUser(input: { email: string; password: string; role: string; customerId?: string }) {
    const { password, ...rest } = input;
    if (await this.users.exists({ email: input.email })) return false;
    await this.users.create({ ...rest, passwordHash: await hashPassword(password) });
    return true;
  }
}
