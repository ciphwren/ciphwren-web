// SPDX-FileCopyrightText: © 2017 EteSync Authors
// SPDX-License-Identifier: AGPL-3.0-only

import { it, expect, vi, afterEach } from "vitest";

// The constants are read from the environment when the module loads, so each case loads it again after
// setting the environment (a static import would load it once)
async function constantsWith(env: { server?: string, signup?: string }) {
  vi.stubEnv("REACT_APP_DEFAULT_API_PATH", env.server);
  vi.stubEnv("VITE_SIGNUP_URL", env.signup);
  vi.resetModules();
  return await import("./index");
}

afterEach(() => {
  vi.unstubAllEnvs();
});

it("defaults to the hosted server and its dashboard for signups", async () => {
  const C = await constantsWith({});
  expect(C.defaultServerUrl).toBe("https://api.ciphwren.com/");
  expect(C.signupUrl).toBe("https://app.ciphwren.com/signup");
});

it("has no default server or signup URL when they are set to empty", async () => {
  const C = await constantsWith({ server: "", signup: "" });
  expect(C.defaultServerUrl).toBeUndefined();
  expect(C.signupUrl).toBeUndefined();
});

it("signs up on a custom default server directly unless a signup URL is set", async () => {
  const C = await constantsWith({ server: "https://etebase.example.com/" });
  expect(C.defaultServerUrl).toBe("https://etebase.example.com/");
  expect(C.signupUrl).toBeUndefined();
});
