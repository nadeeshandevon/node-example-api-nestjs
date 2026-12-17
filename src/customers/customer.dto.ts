import { Allow, IsString, Matches, ValidateIf } from "class-validator";

const NOT_BLANK = /\S/;

export class CreateCustomerDto {
  @IsString()
  @Matches(NOT_BLANK)
  firstName: string;

  @IsString()
  @Matches(NOT_BLANK)
  lastName: string;

  @IsString()
  @Matches(NOT_BLANK)
  email: string;

  @Allow()
  phone?: string;
}

// ValidateIf rather than IsOptional: a field may be omitted, but null is rejected
export class UpdateCustomerDto {
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @Matches(NOT_BLANK)
  firstName?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @Matches(NOT_BLANK)
  lastName?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @Matches(NOT_BLANK)
  email?: string;

  // An empty string clears the phone number
  @Allow()
  phone?: string;
}
