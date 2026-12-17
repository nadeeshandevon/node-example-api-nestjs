import type { INestApplicationContext } from "@nestjs/common";
import { CustomersApi } from "../customers/index.js";
import { AuthService } from "../shared/auth/index.js";

// Initial values only. After seeding, the roles collection is the source of truth,
// and re-running the seed does not overwrite roles or users that already exist.
const crud = (resource: string) =>
  ["read", "create", "update", "delete"].map((action) => `${resource}:${action}:any`);

const roles = {
  admin: ["profile:read:any", ...crud("customers"), ...crud("products"), ...crud("orders")],
  customer: [
    "profile:read:own",
    "customers:read:own",
    "customers:update:own",
    "products:read:any",
    "orders:read:own",
    "orders:create:own",
  ],
};

export async function seed(
  app: INestApplicationContext,
  passwords: { admin: string; customer: string }
) {
  const auth = app.get(AuthService);
  for (const [name, permissions] of Object.entries(roles)) await auth.ensureRole(name, permissions);

  const customerId = await app.get(CustomersApi, { strict: false }).ensure({
    firstName: "Demo",
    lastName: "Customer",
    email: "customer@example.com",
  });
  const users = [
    { email: "admin@example.com", password: passwords.admin, role: "admin" },
    { email: "customer@example.com", password: passwords.customer, role: "customer", customerId },
  ];
  const results = [];
  for (const user of users) {
    results.push({ email: user.email, password: user.password, created: await auth.ensureUser(user) });
  }
  return results;
}
