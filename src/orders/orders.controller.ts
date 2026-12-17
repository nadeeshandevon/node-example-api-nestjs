import { BadRequestException, Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, ValidationPipe } from "@nestjs/common";
import { Can, CurrentAccess, type Access } from "../shared/auth/index.js";
import { CreateOrderDto, UpdateOrderDto } from "./order.dto.js";
import { OrdersService } from "./orders.service.js";

const validate = new ValidationPipe({
  whitelist: true,
  transform: true,
  exceptionFactory: () => new BadRequestException("Invalid order data"),
});

@Controller("orders")
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Can("orders", "read", { own: true })
  @Get()
  list(@CurrentAccess() access: Access) {
    return this.orders.list(access);
  }

  @Can("orders", "read", { own: true })
  @Get(":id")
  get(@Param("id") id: string, @CurrentAccess() access: Access) {
    return this.orders.get(id, access);
  }

  @Can("orders", "create", { own: true })
  @Post()
  create(@Body(validate) body: CreateOrderDto, @CurrentAccess() access: Access) {
    return this.orders.create(body, access);
  }

  @Can("orders", "update", { own: true })
  @Patch(":id")
  update(
    @Param("id") id: string,
    @Body(validate) body: UpdateOrderDto,
    @CurrentAccess() access: Access
  ) {
    return this.orders.update(id, body, access);
  }

  @Can("orders", "delete", { own: true })
  @Delete(":id")
  @HttpCode(204)
  delete(@Param("id") id: string, @CurrentAccess() access: Access) {
    return this.orders.delete(id, access);
  }
}
