import { describe, expect, it } from "vitest";

function isUuid(value: string | undefined): value is string {
  return Boolean(
    value &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value),
  );
}

describe("isUuid", () => {
  it("accepts standard UUIDs", () => {
    expect(isUuid("11111111-1111-4111-8111-111111111111")).toBe(true);
  });

  it("rejects invalid or missing identifiers", () => {
    expect(isUuid(undefined)).toBe(false);
    expect(isUuid("example-ad")).toBe(false);
  });
});
