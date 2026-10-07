"use client";

import { useState } from "react";
import {
  brandColors,
  semanticColors,
  chartColors,
  sidebarColors,
  type ColorToken,
} from "../_data/tokens";
import { Check, Copy } from "lucide-react";

function ColorSwatch({ token }: { token: ColorToken }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Handle rgba values
  const isRgba = token.value.includes("rgba");
  const displayColor = isRgba
    ? token.value
    : token.value;

  return (
    <div className="flex flex-col gap-2">
      <div
        className="h-16 rounded-lg border border-[var(--border)]"
        style={{
          backgroundColor: displayColor,
        }}
      />
      <div className="space-y-1">
        <h4 className="font-medium text-sm">{token.name}</h4>
        <p className="text-xs text-[var(--muted-foreground)]">{token.usage}</p>
        <div className="flex gap-2">
          <button
            onClick={() => handleCopy(token.value)}
            className="flex items-center gap-1 rounded px-2 py-1 text-xs bg-[var(--input)] hover:bg-[rgba(255,255,255,0.12)] text-[var(--muted-foreground)] transition"
          >
            {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
            {token.value.length > 20 ? `${token.value.slice(0, 17)}...` : token.value}
          </button>
          <button
            onClick={() => handleCopy(token.variable)}
            className="flex items-center gap-1 rounded px-2 py-1 text-xs bg-[var(--input)] hover:bg-[rgba(255,255,255,0.12)] text-[var(--muted-foreground)] transition"
          >
            {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
            var
          </button>
        </div>
      </div>
    </div>
  );
}

export function ColorSection() {
  return (
    <div className="space-y-12">
      {/* Brand Palette */}
      <div>
        <h3 className="text-lg font-semibold mb-6">Brand Palette</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {brandColors.map((color) => (
            <ColorSwatch key={color.variable} token={color} />
          ))}
        </div>
      </div>

      {/* Semantic Colors */}
      <div>
        <h3 className="text-lg font-semibold mb-6">Semantic Colors</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {semanticColors.map((color) => (
            <ColorSwatch key={color.variable} token={color} />
          ))}
        </div>
      </div>

      {/* Chart Colors */}
      <div>
        <h3 className="text-lg font-semibold mb-6">Chart Colors</h3>
        <p className="text-sm text-[var(--muted-foreground)] mb-4">Note: Chart 2 & 5 are quasi-invisible on dark backgrounds (DEBT)</p>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {chartColors.map((color) => (
            <ColorSwatch key={color.variable} token={color} />
          ))}
        </div>
      </div>

      {/* Sidebar Colors */}
      <div>
        <h3 className="text-lg font-semibold mb-6">Sidebar Colors</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {sidebarColors.map((color) => (
            <ColorSwatch key={color.variable} token={color} />
          ))}
        </div>
      </div>
    </div>
  );
}
