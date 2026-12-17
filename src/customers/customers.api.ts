import { Injectable } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { Customer } from "./customer.schema.js";

/** What other modules are allowed to know about customers. */
@Injectable()
export class CustomersApi {
  constructor(@InjectModel(Customer.name) private readonly model: Model<Customer>) {}

  async exists(id: string): Promise<boolean> {
    return (await this.model.exists({ _id: id })) !== null;
  }

  /** Returns the id of the customer with this email, creating the customer if needed. */
  async ensure(input: { firstName: string; lastName: string; email: string }): Promise<string> {
    const found = await this.model.findOne({ email: input.email }).lean().exec();
    return found ? found._id : (await this.model.create(input))._id;
  }
}
