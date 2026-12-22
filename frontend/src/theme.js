import { createSystem, defaultConfig, defineConfig } from "@chakra-ui/react";

const config = defineConfig({
  theme: {
    tokens: {
      fonts: {
        body: { value: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" },
        heading: { value: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }
      }
    },
    semanticTokens: {
      colors: {
        workspace: {
          canvas: { value: "{colors.gray.50}" },
          surface: { value: "{colors.white}" },
          ink: { value: "{colors.gray.900}" },
          muted: { value: "{colors.gray.600}" },
          border: { value: "{colors.gray.200}" },
          accent: { value: "{colors.blue.600}" },
          subtle: { value: "{colors.blue.50}" },
          success: { value: "{colors.green.700}" },
          warning: { value: "{colors.orange.700}" },
          danger: { value: "{colors.red.700}" }
        }
      }
    },
    recipes: {
      button: {
        base: {
          borderRadius: "lg",
          fontWeight: "semibold"
        }
      }
    }
  }
});

export const system = createSystem(defaultConfig, config);
