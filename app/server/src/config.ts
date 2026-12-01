import { join, resolve } from "node:path";

/** Repo root (app/server/src → ../../..). */
export const ROOT = resolve(import.meta.dir, "../../..");
export const PORT = 47310; // unusual on purpose: avoids clashing with other local dev servers
export const HOST = "127.0.0.1";
export const PYTHON = join(ROOT, ".venv/bin/python");
