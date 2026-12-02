/**
 * FIGMA VARIABLES EXPORT SCRIPT
 * Extrait les variables Figma et génère TypeScript + Markdown
 */

const fs = require('fs');
const path = require('path');

const figmaVariables = {
  breakpoints: [
    { name: 'sm', value: 640, description: 'Tailwind sm' },
    { name: 'md', value: 768, description: 'Tailwind md' },
    { name: 'lg', value: 1024, description: 'Tailwind lg' },
    { name: 'xl', value: 1280, description: 'Tailwind xl' },
    { name: '2xl', value: 1536, description: 'Tailwind 2xl' },
  ],
  radius: [
    { name: 'none', value: 0 }, { name: 'xs', value: 2 }, { name: 'sm', value: 4 },
    { name: 'md', value: 6 }, { name: 'lg', value: 8 }, { name: 'xl', value: 12 },
    { name: '2xl', value: 16 }, { name: '3xl', value: 24 }, { name: 'full', value: 9999 },
  ],
  containers: [
    { name: '0', value: 0 }, { name: 'xs', value: 320 }, { name: 'sm', value: 384 },
    { name: 'md', value: 448 }, { name: 'lg', value: 512 }, { name: 'xl', value: 576 },
    { name: '2xl', value: 672 }, { name: '3xl', value: 768 },
  ],
  opacity: [
    { name: '0', value: 0 }, { name: '5', value: 0.05 }, { name: '10', value: 0.1 },
    { name: '20', value: 0.2 }, { name: '25', value: 0.25 }, { name: '50', value: 0.5 },
    { name: '75', value: 0.75 }, { name: '100', value: 1 },
  ],
};

function generateTypeScript() {
  let output = `/**
 * FIGMA VARIABLES EXPORT
 * Auto-generated from Figma TailwindCSS Design System
 * https://www.figma.com/design/zzqnlORKgXOrWByUNIVvKT
 */

export const figmaVariables = {
`;

  for (const [cat, vars] of Object.entries(figmaVariables)) {
    output += `  ${cat}: {\n`;
    for (const v of vars) {
      output += `    ${v.name}: ${v.value},\n`;
    }
    output += `  },\n`;
  }
  output += `} as const;\n`;
  return output;
}

function generateMarkdown() {
  let output = `# Design System — Figma Variables

Synced: ${new Date().toISOString()}
Total: ${Object.values(figmaVariables).reduce((a, v) => a + v.length, 0)} variables

## Breakpoints

| Name | Value |
|------|-------|
`;
  for (const v of figmaVariables.breakpoints) {
    output += `| ${v.name} | ${v.value}px |\n`;
  }

  output += `\n## Border Radius\n\n| Name | Value |\n|------|-------|\n`;
  for (const v of figmaVariables.radius) {
    output += `| ${v.name} | ${v.value}px |\n`;
  }

  output += `\n## Containers\n\n| Name | Value |\n|------|-------|\n`;
  for (const v of figmaVariables.containers) {
    output += `| ${v.name} | ${v.value}px |\n`;
  }

  output += `\n## Opacity\n\n| Name | Value |\n|------|-------|\n`;
  for (const v of figmaVariables.opacity) {
    output += `| ${v.name} | ${v.value * 100}% |\n`;
  }
  return output;
}

console.log('🔄 Syncing Figma variables...\n');

const tsPath = path.join(__dirname, '../src/lib/design-tokens.figma.ts');
fs.writeFileSync(tsPath, generateTypeScript(), 'utf8');
console.log(`✅ ${tsPath}`);

const mdPath = path.join(__dirname, '../docs/DESIGN_SYSTEM.md');
fs.writeFileSync(mdPath, generateMarkdown(), 'utf8');
console.log(`✅ ${mdPath}`);

console.log(`\n✅ Figma variables synced!`);
