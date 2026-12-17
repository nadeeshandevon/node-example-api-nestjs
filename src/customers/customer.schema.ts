import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { randomBytes } from "node:crypto";

// Must stay compatible with the Express app: both use the "customers" collection
@Schema({ collection: "customers", timestamps: true })
export class Customer {
  @Prop({ type: String, default: () => randomBytes(4).toString("hex") })
  _id: string;

  @Prop({ type: String, required: true, trim: true })
  firstName: string;

  @Prop({ type: String, required: true, trim: true })
  lastName: string;

  @Prop({ type: String, required: true, trim: true, lowercase: true, unique: true })
  email: string;

  @Prop({ type: String, trim: true })
  phone?: string;
}

export const CustomerSchema = SchemaFactory.createForClass(Customer);
