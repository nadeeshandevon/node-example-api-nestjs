import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { MongooseModule } from "@nestjs/mongoose";
import { CustomersModule } from "./customers/index.js";
import { OrdersModule } from "./orders/index.js";
import { ProductsModule } from "./products/index.js";
import { AuthModule } from "./shared/auth/index.js";
import { HealthController } from "./health.controller.js";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.get<string>("MONGO_URI") ?? "mongodb://127.0.0.1:27017/customer_api",
      }),
    }),
    AuthModule,
    CustomersModule,
    ProductsModule,
    OrdersModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
