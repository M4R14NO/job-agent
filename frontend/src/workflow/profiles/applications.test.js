import { expect, it } from "vitest";
import { groupApplications } from "./applications";

it("uses the latest saved context per job URL or explicit duplicate, never names alone", () => {
  const job = { company: "Example", job_title: "Engineer", application_status: "applied" };
  const original = { ...job, profile_id: "a", updated_at: "2026-12-01" };
  const copy = { ...job, profile_id: "b", parent_profile_id: "a", branch_reason: "duplicate",
    application_status: "offer", application_date: "2026-12-03", updated_at: "2026-12-04" };
  const linked = { ...job, profile_id: "c", job_url: "https://example.org/jobs/A" };
  const other = { ...linked, profile_id: "d" };
  const separate = { ...job, profile_id: "e" };
  const result = groupApplications([original, linked, separate, other, copy, { profile_id: "base", application_status: "base" }]);
  expect(result).toHaveLength(3);
  expect(result[0]).toMatchObject({ status: "offer", date: "2026-12-03", profiles: [copy, original] });
  expect(result.map(({ profiles }) => profiles)).toContainEqual([linked, other]);
  expect(result.map(({ profiles }) => profiles)).toContainEqual([separate]);
});
