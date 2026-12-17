import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { CreateCustomerDto, UpdateCustomerDto } from "./customer.dto.js";
import { Customer } from "./customer.schema.js";

const toResponse = ({ _id, firstName, lastName, email, phone }: Customer) => ({
  id: _id,
  firstName,
  lastName,
  email,
  phone,
});

// MongoDB error 11000: unique index violation (email)
const rethrowDuplicate = (err: unknown): never => {
  if ((err as { code?: number }).code === 11000) {
    throw new ConflictException("A customer with this email already exists");
  }
  throw err;
};

const found = (doc: Customer | null) => {
  if (!doc) throw new NotFoundException("Customer not found");
  return toResponse(doc);
};

@Injectable()
export class CustomersService {
  constructor(@InjectModel(Customer.name) private readonly model: Model<Customer>) {}

  async list() {
    const docs = await this.model.find().lean().exec();
    return docs.map(toResponse);
  }

  async get(id: string) {
    return found(await this.model.findById(id).lean().exec());
  }

  async create(input: CreateCustomerDto) {
    const saved = await this.model.create(input).catch(rethrowDuplicate);
    return toResponse(saved.toObject());
  }

  async update(id: string, input: UpdateCustomerDto) {
    // Drop omitted fields so they are not overwritten
    const updates = Object.fromEntries(
      Object.entries(input).filter(([, value]) => value !== undefined)
    );
    const doc = await this.model
      .findByIdAndUpdate(id, updates, { returnDocument: "after", runValidators: true })
      .lean()
      .exec()
      .catch(rethrowDuplicate);
    return found(doc);
  }

  async delete(id: string): Promise<void> {
    found(await this.model.findByIdAndDelete(id).lean().exec());
  }
}
