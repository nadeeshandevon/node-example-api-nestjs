import { Type } from "class-transformer";
import { ArrayNotEmpty, IsArray, IsIn, IsInt, IsString, Matches, Max, Min, ValidateIf, ValidateNested } from "class-validator";
import { ORDER_STATUSES, type OrderStatus } from "./order.schema.js";

const NOT_BLANK = /\S/;
const present = (_: unknown, value: unknown) => value !== undefined;

export class OrderItemDto {
  @IsString()
  @Matches(NOT_BLANK)
  productId: string;

  @IsInt()
  @Min(1)
  @Max(10_000)
  quantity: number;
}

export class CreateOrderDto {
  // Required for callers with "any" scope; taken from the user for "own" scope
  @ValidateIf(present)
  @IsString()
  @Matches(NOT_BLANK)
  customerId?: string;

  @IsArray()
  @ArrayNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items: OrderItemDto[];
}

export class UpdateOrderDto {
  @ValidateIf(present)
  @IsIn(ORDER_STATUSES)
  status?: OrderStatus;

  @ValidateIf(present)
  @IsArray()
  @ArrayNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items?: OrderItemDto[];
}
