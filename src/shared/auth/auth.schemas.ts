import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";

@Schema({ collection: "roles", timestamps: true })
export class Role {
  @Prop({ type: String, required: true, unique: true })
  name: string;

  // Format: resource:action:scope, e.g. "orders:read:own" or "products:update:any"
  @Prop({ type: [String], default: [] })
  permissions: string[];
}

@Schema({ collection: "users", timestamps: true })
export class User {
  @Prop({ type: String, required: true, unique: true, trim: true, lowercase: true })
  email: string;

  @Prop({ type: String, required: true, select: false })
  passwordHash: string;

  @Prop({ type: String, required: true })
  role: string;

  // Loose reference to a record in the customers module
  @Prop({ type: String })
  customerId?: string;
}

export const RoleSchema = SchemaFactory.createForClass(Role);
export const UserSchema = SchemaFactory.createForClass(User);
