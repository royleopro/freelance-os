import type { Preview } from "@storybook/nextjs-vite";
import "../src/docs/tokens/theme-static.css";
import "../src/app/globals.css";
import { applyDocGlobals } from "../src/docs/lib/doc-globals";

const preview: Preview = {
  globalTypes: {
    theme: {
      description: "Thème",
      toolbar: {
        title: "Thème",
        icon: "mirror",
        dynamicTitle: true,
        items: [
          { value: "dark", title: "Dark" },
          { value: "light", title: "Light" },
        ],
      },
    },
    context: {
      description: "Contexte",
      toolbar: {
        title: "Contexte",
        icon: "component",
        dynamicTitle: true,
        items: [
          { value: "site", title: "Site" },
          { value: "crm", title: "CRM" },
        ],
      },
    },
  },
  initialGlobals: { theme: "dark", context: "site" },
  parameters: {
    layout: "centered",
    backgrounds: { default: "app" },
    controls: {
      matchers: { color: /(background|color)$/i, date: /Date$/i },
    },
    a11y: { test: "todo" },
  },
  decorators: [
    (Story, context) => {
      applyDocGlobals({ theme: String(context.globals.theme), context: String(context.globals.context) });
      return (
        <div className="bg-background text-foreground">
          <Story />
        </div>
      );
    },
  ],
};

export default preview;
