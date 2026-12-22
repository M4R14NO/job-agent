import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchModels } from "./llm";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchModels", () => {
  it("uses the server-configured model rather than the first listed model", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        models: ["embedding-model", "chat-model"],
        default_model: "chat-model",
      }),
    }));

    await expect(fetchModels()).resolves.toBe("chat-model");
  });

  it("reports a missing configured model", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ models: ["embedding-model"] }),
    }));

    await expect(fetchModels()).rejects.toThrow("The server did not provide a default AI model.");
  });
});
