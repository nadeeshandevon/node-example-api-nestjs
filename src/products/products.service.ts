import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { CreateProductDto, UpdateProductDto } from "./product.dto.js";
import { Product } from "./product.schema.js";

const toResponse = ({ _id, name, sku, priceCents, active }: Product) => ({
  id: _id,
  name,
  sku,
  priceCents,
  active,
});

const rethrowDuplicate = (err: unknown): never => {
  if ((err as { code?: number }).code === 11000) {
    throw new ConflictException("A product with this SKU already exists");
  }
  throw err;
};

const found = (doc: Product | null) => {
  if (!doc) throw new NotFoundException("Product not found");
  return toResponse(doc);
};

@Injectable()
export class ProductsService {
  constructor(@InjectModel(Product.name) private readonly model: Model<Product>) {}

  async list() {
    return (await this.model.find().lean().exec()).map(toResponse);
  }

  async get(id: string) {
    return found(await this.model.findById(id).lean().exec());
  }

  async create(input: CreateProductDto) {
    const saved = await this.model.create(input).catch(rethrowDuplicate);
    return toResponse(saved.toObject());
  }

  async update(id: string, input: UpdateProductDto) {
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
