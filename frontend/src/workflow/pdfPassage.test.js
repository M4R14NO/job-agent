import { expect, it } from "vitest";
import { findPdfPassage } from "./pdfPassage";

function documentWith(...pages) {
  return {
    numPages: pages.length,
    getPage: (number) => ({
      getTextContent: () => ({ items: pages[number - 1].map((str, i) => ({
        str, hasEOL: true, width: 100, height: 10, transform: [1, 0, 0, 1, 20, 30 + i * 12]
      })) }),
      getViewport: () => ({ width: 200, height: 100, convertToViewportPoint: (x, y) => [x, y] })
    })
  };
}

it("locates a wrapped passage on another page using zoom-independent coordinates", async () => {
  const match = await findPdfPassage(documentWith(["Other"], ["Fine-tuned", "models"]), "Fine-tuned models");
  expect(match.number).toBe(2);
  expect(match.boxes).toHaveLength(2);
  expect(match.boxes[0]).toMatchObject({ left: "10%", top: "20%", width: "50%" });
});

it("does not mark ambiguous or partial skill matches", async () => {
  expect(await findPdfPassage(documentWith(["Go"], ["Go"]), "Go")).toBeNull();
  expect(await findPdfPassage(documentWith(["Google"]), "Go")).toBeNull();
});
