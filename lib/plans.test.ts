import { describe, expect, it } from "vitest";
import { PLANS, type Plan } from "./plans";

describe("PLANS", () => {
  it("defines a free and a paid tier", () => {
    const keys = Object.keys(PLANS) as Plan[];
    expect(keys).toEqual(["FREE", "PRO"]);
  });

  it("keeps the labels in sync with the byte limits", () => {
    expect(PLANS.FREE.storageLimit).toBe(500 * 1024 * 1024);
    expect(PLANS.FREE.storageLabel).toBe("500 MB");
    expect(PLANS.PRO.storageLimit).toBe(50 * 1024 * 1024 * 1024);
    expect(PLANS.PRO.storageLabel).toBe("50 GB");
  });

  it("gives the paid tier more storage and connections", () => {
    expect(PLANS.PRO.storageLimit).toBeGreaterThan(PLANS.FREE.storageLimit);
    expect(PLANS.PRO.maxAiConnections).toBeGreaterThan(PLANS.FREE.maxAiConnections);
    expect(PLANS.PRO.price).toBeGreaterThan(PLANS.FREE.price);
    expect(PLANS.FREE.price).toBe(0);
  });

  it("has a positive allowance and a name for every tier", () => {
    for (const plan of Object.values(PLANS)) {
      expect(plan.maxAiConnections).toBeGreaterThan(0);
      expect(plan.name.trim().length).toBeGreaterThan(0);
    }
  });
});
