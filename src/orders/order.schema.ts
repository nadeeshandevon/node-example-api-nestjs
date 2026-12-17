import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { randomBytes } from "node:crypto";

export const ORDER_STATUSES = ["pending", "confirmed", "completed", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

@Schema({ _id: false })
export class OrderItem {
  @Prop({ type: String, required: true })
  productId: string;

  // Name and price are copied at order time, so later product edits don't rewrite history
  @Prop({ type: String, required: true })
  name: string;

  @Prop({ type: Number, required: true })
  unitPriceCents: number;

  @Prop({ type: Number, required: true })
  quantity: number;
}

@Schema({ collection: "orders", timestamps: true })
export class Order {
  @Prop({ type: String, default: () => randomBytes(12).toString("hex") })
  _id: string;

  // Loose reference: no ref/populate into the customers module
  @Prop({ type: String, required: true, index: true })
  customerId: string;

  @Prop({ type: String, enum: ORDER_STATUSES, default: "pending" })
  status: OrderStatus;

  @Prop({ type: [SchemaFactory.createForClass(OrderItem)], required: true })
  items: OrderItem[];

  @Prop({ type: Number, required: true })
  totalCents: number;
}

export const OrderSchema = SchemaFactory.createForClass(Order);
