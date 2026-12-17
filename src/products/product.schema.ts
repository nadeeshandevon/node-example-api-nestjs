import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { randomBytes } from "node:crypto";

@Schema({ collection: "products", timestamps: true })
export class Product {
  @Prop({ type: String, default: () => randomBytes(12).toString("hex") })
  _id: string;

  @Prop({ type: String, required: true, trim: true })
  name: string;

  @Prop({ type: String, required: true, trim: true, unique: true })
  sku: string;

  // Integer cents, to avoid floating point money
  @Prop({ type: Number, required: true })
  priceCents: number;

  @Prop({ type: Boolean, default: true })
  active: boolean;
}

export const ProductSchema = SchemaFactory.createForClass(Product);
