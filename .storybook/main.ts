import type { StorybookConfig } from "@storybook/nextjs-vite";
import { mergeConfig } from "vite";

const config: StorybookConfig = {
  stories: [
    "../src/components/ui/**/*.stories.@(ts|tsx)",
    "../src/components/layout/**/*.stories.@(ts|tsx)",
    "../src/docs/**/*.mdx",
  ],
  addons: ["@storybook/addon-a11y", "@storybook/addon-docs"],
  framework: {
    name: "@storybook/nextjs-vite",
    options: {},
  },
  staticDirs: ["../public"],
  async viteFinal(viteConfig) {
    return mergeConfig(viteConfig, {
      resolve: { conditions: ["import", "module", "default"] },
    });
  },
};

export default config;
