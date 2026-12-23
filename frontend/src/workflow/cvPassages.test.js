import { expect, it } from "vitest";
import { guidedPlacements } from "./cvPassages";

it("recommends only distinct evidence, not the first or a tied role", () => {
  const role = (organization, text) => ({ organization, bullets: [{ text }] });
  const data = { experience: [role("Acme", "Developed APIs"), role("Acme Labs", "Python model training")] };
  const suggest = (notes) => guidedPlacements(data, {}, { requirement: "ML" }, notes).suggested;
  expect(suggest("Fine-tuned transformers")).toBeNull();
  expect(suggest("At Acme Labs")).toMatchObject({ path: ["experience", 1, "bullets"] });
  expect(suggest("Python model training")).toMatchObject({ path: ["experience", 1, "bullets"] });
  data.experience.push(data.experience[1]);
  expect(suggest("Python model training at Acme Labs")).toBeNull();
  const { placements } = guidedPlacements(data, {}, { requirement: "ML" }, "");
  expect(new Set(placements.map((item) => item.label)).size).toBe(placements.length);
});
