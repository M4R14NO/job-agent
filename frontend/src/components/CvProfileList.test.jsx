import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ChakraProvider } from "@chakra-ui/react";
import { system } from "../theme";
import CvProfileList from "./CvProfileList";

const render = (props) => renderToStaticMarkup(
  <ChakraProvider value={system}>
    <CvProfileList profiles={[]} selectedIds={new Set()} setSelectedIds={() => {}} {...props} />
  </ChakraProvider>
);

describe("My CVs document list", () => {
  it("distinguishes an empty library from a retryable loading failure", () => {
    expect(render({})).toContain("No CVs yet.");
    const failed = render({ error: "Service unavailable", onRetry: () => {} });
    expect(failed).toContain('role="alert"');
    expect(failed).toContain("Service unavailable");
    expect(failed).toContain("Retry loading CVs");
    expect(failed).not.toContain("No CVs yet.");
    const loading = render({ loading: true });
    expect(loading).toContain("Loading CVs...");
    expect(loading).not.toContain("No CVs yet.");
  });
  it("orders documents by last edit and exposes language, status and actions for each document ID", () => {
    const markup = render({
      profiles: [
        { profile_id: "older-cv", template_id: "awesomecv", updated_at: "2026-01-01", audit: { output_language: "german" } },
        { profile_id: "recent-cv", company: "Example", job_title: "Engineer", application_status: "applied",
          template_id: "hipstercv", updated_at: "2026-02-01", audit: { output_language: "english" } }
      ],
      onDownload: () => {},
      onDuplicate: () => {},
      onTailor: () => {}
    });
    expect(markup.indexOf('aria-label="Open CV recent-cv"')).toBeLessThan(markup.indexOf('aria-label="Open CV older-cv"'));
    expect(markup).toContain("English");
    expect(markup).toContain("German");
    expect(markup).toContain("Base CV");
    expect(markup).toContain('aria-label="Filter CVs by status"');
    expect(markup).toContain('aria-label="Actions for recent-cv"');
    expect(markup).toContain('aria-label="Actions for older-cv"');
    expect(markup).toContain("Download PDF");
    expect(markup).toContain("Duplicate");
    expect(markup).toContain("Tailor to job");
  });
});
