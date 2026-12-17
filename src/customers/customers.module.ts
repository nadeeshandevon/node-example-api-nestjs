import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { CustomersController } from "./customers.controller.js";
import { CustomersService } from "./customers.service.js";
import { CustomersApi } from "./customers.api.js";
import { Customer, CustomerSchema } from "./customer.schema.js";

@Module({
  imports: [MongooseModule.forFeature([{ name: Customer.name, schema: CustomerSchema }])],
  controllers: [CustomersController],
  providers: [CustomersService, CustomersApi],
  exports: [CustomersApi],
})
export class CustomersModule {}
