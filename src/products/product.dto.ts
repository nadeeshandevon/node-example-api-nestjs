import { IsBoolean, IsInt, IsString, Matches, Max, Min, ValidateIf } from "class-validator";

const NOT_BLANK = /\S/;
const MAX_CENTS = 1_000_000_000;
const present = (_: unknown, value: unknown) => value !== undefined;

export class CreateProductDto {
  @IsString()
  @Matches(NOT_BLANK)
  name: string;

  @IsString()
  @Matches(NOT_BLANK)
  sku: string;

  @IsInt()
  @Min(0)
  @Max(MAX_CENTS)
  priceCents: number;

  @ValidateIf(present)
  @IsBoolean()
  active?: boolean;
}

export class UpdateProductDto {
  @ValidateIf(present)
  @IsString()
  @Matches(NOT_BLANK)
  name?: string;

  @ValidateIf(present)
  @IsString()
  @Matches(NOT_BLANK)
  sku?: string;

  @ValidateIf(present)
  @IsInt()
  @Min(0)
  @Max(MAX_CENTS)
  priceCents?: number;

  @ValidateIf(present)
  @IsBoolean()
  active?: boolean;
}
