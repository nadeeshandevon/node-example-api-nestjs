import { BadRequestException, Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, ValidationPipe } from "@nestjs/common";
import { Can } from "../shared/auth/index.js";
import { CreateProductDto, UpdateProductDto } from "./product.dto.js";
import { ProductsService } from "./products.service.js";

const validate = new ValidationPipe({
  whitelist: true,
  exceptionFactory: () => new BadRequestException("Invalid product data"),
});

@Controller("products")
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Can("products", "read")
  @Get()
  list() {
    return this.products.list();
  }

  @Can("products", "read")
  @Get(":id")
  get(@Param("id") id: string) {
    return this.products.get(id);
  }

  @Can("products", "create")
  @Post()
  create(@Body(validate) body: CreateProductDto) {
    return this.products.create(body);
  }

  @Can("products", "update")
  @Patch(":id")
  update(@Param("id") id: string, @Body(validate) body: UpdateProductDto) {
    return this.products.update(id, body);
  }

  @Can("products", "delete")
  @Delete(":id")
  @HttpCode(204)
  delete(@Param("id") id: string) {
    return this.products.delete(id);
  }
}
