"use client";

import { useState } from "react";
import { ColorSection } from "./_sections/colors";
import { TypographySection } from "./_sections/typography";
import { RadiusSpacingSection } from "./_sections/radius-spacing";
import { UIComponentsSection } from "./_sections/ui-components";
import { BusinessComponentsSection } from "./_sections/business-components";
import { DebtSection } from "./_sections/debt";
import { Card } from "@/components/ui/card";

type TabId = "colors" | "typography" | "radius" | "ui" | "business" | "debt";

const tabs: { id: TabId; label: string; icon: string }[] = [
  { id: "colors", label: "Colors", icon: "🎨" },
  { id: "typography", label: "Typography", icon: "✏️" },
  { id: "radius", label: "Radius & Spacing", icon: "📐" },
  { id: "ui", label: "UI Components", icon: "🔲" },
  { id: "business", label: "Business Components", icon: "💼" },
  { id: "debt", label: "Debt & Issues", icon: "⚠️" },
];

export default function StyleguidePage() {
  const [activeTab, setActiveTab] = useState<TabId>("colors");

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold font-heading mb-2">Freelance OS Styleguide</h1>
        <p className="text-[#767676]">
          Complete design system documentation: tokens, components, and design debt tracking.
        </p>
      </div>

      {/* Tabs Navigation */}
      <div className="flex flex-wrap gap-2 pb-4 border-b border-[rgba(255,255,255,0.06)]">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
              activeTab === tab.id
                ? "bg-[rgba(10,207,131,0.1)] text-brand-accent border border-brand-accent"
                : "text-[#767676] hover:text-white hover:bg-[rgba(255,255,255,0.04)]"
            }`}
          >
            <span className="mr-1.5">{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="py-6">
        {activeTab === "colors" && <ColorSection />}
        {activeTab === "typography" && <TypographySection />}
        {activeTab === "radius" && <RadiusSpacingSection />}
        {activeTab === "ui" && <UIComponentsSection />}
        {activeTab === "business" && <BusinessComponentsSection />}
        {activeTab === "debt" && <DebtSection />}
      </div>

      {/* Footer Info */}
      <Card className="mt-12 bg-[rgba(10,207,131,0.05)] border-[rgba(10,207,131,0.3)]">
        <div className="p-6">
          <h3 className="font-medium mb-2">Design System Status</h3>
          <ul className="space-y-1 text-sm text-[#767676]">
            <li>📦 <strong>Source:</strong> <code className="bg-[rgba(255,255,255,0.04)] px-1">src/app/(dashboard)/styleguide/_data/tokens.ts</code></li>
            <li>🎨 <strong>CSS Variables:</strong> <code className="bg-[rgba(255,255,255,0.04)] px-1">src/app/globals.css</code></li>
            <li>🧩 <strong>Components:</strong> shadcn/ui (base-nova style, @base-ui/react)</li>
            <li>🚀 <strong>Stack:</strong> Next.js 16.2, React 19, Tailwind v4 (CSS-first config)</li>
            <li>🎯 <strong>Next Step:</strong> Migrate to Figma design system + Code Connect</li>
          </ul>
        </div>
      </Card>
    </div>
  );
}
