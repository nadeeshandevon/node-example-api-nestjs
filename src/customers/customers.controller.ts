import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  Post,
  Put,
  ValidationPipe,
} from "@nestjs/common";
import { CreateCustomerDto, UpdateCustomerDto } from "./customer.dto.js";
import { CustomersService } from "./customers.service.js";
import { Can, CurrentAccess, type Access } from "../shared/auth/index.js";

// A caller with "own" scope must not learn whether other customers exist
const assertAccess = (access: Access, id: string) => {
  if (access.scope === "own" && access.customerId !== id) {
    throw new NotFoundException("Customer not found");
  }
};

const validate = (message: string) =>
  new ValidationPipe({ whitelist: true, exceptionFactory: () => new BadRequestException(message) });

@Controller("customers")
export class CustomersController {
  constructor(private readonly customers: CustomersService) {}

  @Can("customers", "read", { own: true })
  @Get()
  async list(@CurrentAccess() access: Access) {
    if (access.scope === "own") return [await this.customers.get(access.customerId)];
    return this.customers.list();
  }

  @Can("customers", "read", { own: true })
  @Get(":id")
  get(@Param("id") id: string, @CurrentAccess() access: Access) {
    assertAccess(access, id);
    return this.customers.get(id);
  }

  @Can("customers", "create")
  @Post()
  create(@Body(validate("firstName, lastName and email are required")) body: CreateCustomerDto) {
    return this.customers.create(body);
  }

  @Can("customers", "update", { own: true })
  @Put(":id")
  update(
    @Param("id") id: string,
    @CurrentAccess() access: Access,
    @Body(validate("firstName, lastName and email cannot be empty")) body: UpdateCustomerDto
  ) {
    assertAccess(access, id);
    return this.customers.update(id, body);
  }

  @Can("customers", "delete")
  @Delete(":id")
  @HttpCode(204)
  delete(@Param("id") id: string) {
    return this.customers.delete(id);
  }
}
