import { expect, it } from "vitest";
import { beforeAll } from "vitest";
import { browserDb, serverDb } from "./supabase";

beforeAll(() => { process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "test"; process.env.SUPABASE_SERVICE_ROLE_KEY = "test"; }); // createClient needs a non-empty key

it("browserDb returns the same client every time", () => {
  expect(browserDb()).toBe(browserDb());
});
it("serverDb still makes a fresh client per call (no shared auth state on the server)", () => {
  expect(serverDb()).not.toBe(serverDb());
});
