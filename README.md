# Customer & Orders API (NestJS)

A modular monolith built with NestJS 12 and MongoDB: customers, products, orders,
and database-driven role-based access control. Runs on port 3001.

It started as a NestJS version of `node-example-api-mongo` and uses the same
database (`customer_api`) and `customers` collection.

## Structure

```
src/
  customers/     customer records        public API: CustomersApi
  products/      product catalogue       public API: ProductsApi
  orders/        orders and order items  uses CustomersApi and ProductsApi
  shared/auth/   users, roles, login, permission guard
  common/        technical helpers, no domain logic
  seed/          initial roles and users
```

Modules import each other only through their `index.ts` (enforced by
`test/architecture.test.ts`). Orders reference a customer by `customerId` and never
touch the customer model. Order items store a snapshot of product name and price.

## Running

Requires Node 22+ and MongoDB.

```bash
npm install
cp .env.example .env   # then set JWT_SECRET
npm run seed           # creates roles + two users, prints their passwords once
npm run build && npm start
npm test               # uses an in-memory MongoDB
```

Set `SEED_ADMIN_PASSWORD` / `SEED_CUSTOMER_PASSWORD` to choose the seeded passwords.

With Docker: start the MongoDB from `../node-example-api-mongo`, set `JWT_SECRET`
in `.env`, then `docker compose up -d --build`.

## Auth

```bash
curl -X POST localhost:3001/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"admin@example.com","password":"..."}'
# send the returned token as: Authorization: Bearer <accessToken>
```

Permissions are stored in the `roles` collection as `resource:action:scope`, where
scope is `any` (all records) or `own` (records of the user's customer). They are
read on every request, so editing a role takes effect immediately.

| Endpoint | Permission | Seeded `admin` | Seeded `customer` |
|---|---|---|---|
| `GET /health`, `POST /auth/login` | public | yes | yes |
| `GET /auth/me` | `profile:read` | any | own |
| `GET /customers`, `GET /customers/:id` | `customers:read` | any | own |
| `POST /customers` | `customers:create` | any | - |
| `PUT /customers/:id` | `customers:update` | any | own |
| `DELETE /customers/:id` | `customers:delete` | any | - |
| `GET /products`, `GET /products/:id` | `products:read` | any | any |
| `POST`, `PATCH`, `DELETE /products` | `products:create/update/delete` | any | - |
| `GET /orders`, `GET /orders/:id` | `orders:read` | any | own |
| `POST /orders` | `orders:create` | any | own |
| `PATCH /orders/:id` | `orders:update` | any | - |
| `DELETE /orders/:id` | `orders:delete` | any | - |

Order status flow: `pending` -> `confirmed` -> `completed`, with `cancelled` reachable
from `pending` or `confirmed`. Items can be changed only while `pending`.
