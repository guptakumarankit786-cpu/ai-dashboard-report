import { expect, test } from "vitest";
import { mapPool } from "./pool";

test("mapPool caps concurrency, keeps order, and settles failures", async () => {
  let active = 0;
  let peak = 0;
  const res = await mapPool([1, 2, 3, 4, 5, 6, 7], 3, async (n) => {
    active++;
    peak = Math.max(peak, active);
    await new Promise((r) => setTimeout(r, 5));
    active--;
    if (n === 4) throw new Error("boom");
    return n * 10;
  });
  expect(peak).toBe(3);
  expect(res.map((r) => (r.status === "fulfilled" ? r.value : "x"))).toEqual([10, 20, 30, "x", 50, 60, 70]);
});
