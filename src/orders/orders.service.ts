import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { CustomersApi } from "../customers/index.js";
import { ProductsApi } from "../products/index.js";
import type { Access } from "../shared/auth/index.js";
import { CreateOrderDto, OrderItemDto, UpdateOrderDto } from "./order.dto.js";
import { Order, OrderItem, type OrderStatus } from "./order.schema.js";

const TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};

const toResponse = ({ _id, customerId, status, items, totalCents }: Order) => ({
  id: _id,
  customerId,
  status,
  items: items.map(({ productId, name, unitPriceCents, quantity }) => ({
    productId,
    name,
    unitPriceCents,
    quantity,
  })),
  totalCents,
});

const total = (items: OrderItem[]) =>
  items.reduce((sum, item) => sum + item.unitPriceCents * item.quantity, 0);

const scoped = (access: Access) =>
  access.scope === "own" ? { customerId: access.customerId } : {};

@Injectable()
export class OrdersService {
  constructor(
    @InjectModel(Order.name) private readonly model: Model<Order>,
    private readonly customers: CustomersApi,
    private readonly products: ProductsApi
  ) {}

  async list(access: Access) {
    return (await this.model.find(scoped(access)).lean().exec()).map(toResponse);
  }

  async get(id: string, access: Access) {
    const doc = await this.model.findOne({ _id: id, ...scoped(access) }).lean().exec();
    if (!doc) throw new NotFoundException("Order not found");
    return toResponse(doc);
  }

  async create(input: CreateOrderDto, access: Access) {
    const customerId = await this.resolveCustomer(input.customerId, access);
    const items = await this.priceItems(input.items);
    const saved = await this.model.create({ customerId, items, totalCents: total(items) });
    return toResponse(saved.toObject());
  }

  async update(id: string, input: UpdateOrderDto, access: Access) {
    const current = await this.get(id, access);
    const updates: Partial<Order> = {};
    if (input.items) {
      if (current.status !== "pending") {
        throw new ConflictException("Items can only be changed while the order is pending");
      }
      updates.items = await this.priceItems(input.items);
      updates.totalCents = total(updates.items);
    }
    if (input.status && input.status !== current.status) {
      if (!TRANSITIONS[current.status].includes(input.status)) {
        throw new ConflictException(`Cannot change status from ${current.status} to ${input.status}`);
      }
      updates.status = input.status;
    }
    // Matching on the status we validated against guards against concurrent changes
    const doc = await this.model
      .findOneAndUpdate(
        { _id: id, status: current.status, ...scoped(access) },
        updates,
        { returnDocument: "after", runValidators: true }
      )
      .lean()
      .exec();
    if (!doc) throw new ConflictException("Order was modified by another request");
    return toResponse(doc);
  }

  async delete(id: string, access: Access): Promise<void> {
    const doc = await this.model.findOneAndDelete({ _id: id, ...scoped(access) }).lean().exec();
    if (!doc) throw new NotFoundException("Order not found");
  }

  private async resolveCustomer(requested: string | undefined, access: Access) {
    if (access.scope === "own" && requested && requested !== access.customerId) {
      throw new ForbiddenException("Forbidden");
    }
    const id = access.scope === "own" ? access.customerId : requested;
    if (!id) throw new BadRequestException("customerId is required");
    if (!(await this.customers.exists(id))) throw new BadRequestException("Customer not found");
    return id;
  }

  private async priceItems(lines: OrderItemDto[]): Promise<OrderItem[]> {
    const found = await this.products.findSellable(lines.map((line) => line.productId));
    const byId = new Map(found.map((product) => [product.id, product]));
    return lines.map(({ productId, quantity }) => {
      const product = byId.get(productId);
      if (!product) throw new BadRequestException(`Product ${productId} is not available`);
      return { productId, quantity, name: product.name, unitPriceCents: product.priceCents };
    });
  }
}
