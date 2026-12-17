import { Injectable } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { Product } from "./product.schema.js";

export interface SellableProduct {
  id: string;
  name: string;
  priceCents: number;
}

/** What other modules are allowed to know about products. */
@Injectable()
export class ProductsApi {
  constructor(@InjectModel(Product.name) private readonly model: Model<Product>) {}

  /** Active products among the given ids. Unknown or inactive ids are left out. */
  async findSellable(ids: string[]): Promise<SellableProduct[]> {
    const docs = await this.model.find({ _id: { $in: ids }, active: true }).lean().exec();
    return docs.map(({ _id, name, priceCents }) => ({ id: _id, name, priceCents }));
  }
}
