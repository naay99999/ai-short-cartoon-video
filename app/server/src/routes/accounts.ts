import { Elysia } from "elysia";
import type { Catalog } from "../catalog";
import { accountParams } from "./params";

export const accountRoutes = (catalog: Catalog) =>
  new Elysia()
    .get("/api/accounts", () => catalog.accounts())
    .get(
      "/api/accounts/:account",
      async ({ params, status }) => (await catalog.account(params.account)) ?? status(404, { error: "not found" }),
      { params: accountParams },
    );
