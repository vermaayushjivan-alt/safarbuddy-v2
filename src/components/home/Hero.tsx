// ROOT PATH: src/components/home/Hero.tsx
"use client";

// HOME-HOTEL-SEARCH-01: Hotels is the primary/default tab and the only one
// with an in-place search form (the shared HotelSearchBar, same component used
// on /hotels, which navigates to real search results).
//
// HERO-TABS-01: the desktop tab row now matches the mobile service grid
// (src/components/home/ServicesGrid.tsx):
//   - Hotels   -> live, shows the hotel search form.
//   - Holiday  -> live, there is no package search form yet, so the tab routes
//                 straight to /packages (the real package listing).
//   - Flights, Bus, Train, Visa, Forex -> disabled with a "Soon" badge, so
//     nobody clicks into an unfinished tab. They have no booking backend in
//     this repo (see PROJECT_STATUS.md).

import { useRouter } from "next/navigation";
import { useState } from "react";
import { HotelSearchBar } from "@/components/public/HotelSearchBar";

type HeroTab =
  | { label: string; kind: "search" } // shows its form inside the card
  | { label: string; kind: "link"; href: string } // live, but lives on its own page
  | { label: string; kind: "soon" }; // no backend yet

const tabs: HeroTab[] = [
  { label: "Hotels", kind: "search" },
  { label: "Flights", kind: "soon" },
  { label: "Bus", kind: "soon" },
  { label: "Train", kind: "soon" },
  { label: "Holiday", kind: "link", href: "/packages" },
  { label: "Visa", kind: "soon" },
  { label: "Forex", kind: "soon" },
];

export default function Hero() {
  const router = useRouter();
  // Only "search" tabs can be selected; today that is just Hotels (index 0).
  const [activeTab, setActiveTab] = useState(0);

  const handleSelect = (tab: HeroTab, index: number) => {
    if (tab.kind === "soon") return;
    if (tab.kind === "link") {
      router.push(tab.href);
      return;
    }
    setActiveTab(index);
  };

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-deep via-deep to-deep-2 pb-16 pt-8 text-cream sm:pb-28 sm:pt-16">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "radial-gradient(circle, #ffffff 1px, transparent 1px)",
          backgroundSize: "22px 22px",
        }}
      />

      <div className="relative mx-auto max-w-7xl px-6">
        <div className="reveal max-w-2xl">
          <span className="route-tag inline-block rounded-full border border-white/25 px-3 py-1 text-xs text-cream/80">
            STAYS ACROSS INDIA · ONE SEARCH
          </span>
          <h1 className="mt-5 font-display text-4xl leading-[1.1] sm:text-5xl">
            Apna agla stay dhoondo.
          </h1>
          <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-cream/75">
            Hotels, homestays aur resorts — sahi jagah, sahi kimat.
            Search karo, book karo, nishchint ho jao.
          </p>
        </div>

        {/* Search card */}
        <div
          className="reveal ticket-notch relative mx-auto mt-6 max-w-4xl sm:mt-10 rounded-2xl bg-white text-ink shadow-[0_30px_60px_-20px_rgba(11,47,92,0.55)]"
          style={{ animationDelay: "120ms" }}
        >
          <div
            role="tablist"
            aria-label="Travel type"
            className="hidden flex-wrap gap-1 border-b border-dashed border-deep/15 px-5 pt-4 sm:flex sm:px-7"
          >
            {tabs.map((tab, i) => {
              const isSoon = tab.kind === "soon";
              const isActive = tab.kind === "search" && activeTab === i;

              return (
                <button
                  key={tab.label}
                  role="tab"
                  type="button"
                  aria-selected={isActive}
                  // Disabled tabs are skipped by the keyboard and announced as
                  // unavailable; the visible "Soon" badge explains why.
                  disabled={isSoon}
                  aria-disabled={isSoon}
                  onClick={() => handleSelect(tab, i)}
                  // Warm the route up so Holiday -> /packages feels instant.
                  onMouseEnter={
                    tab.kind === "link" ? () => router.prefetch(tab.href) : undefined
                  }
                  onFocus={
                    tab.kind === "link" ? () => router.prefetch(tab.href) : undefined
                  }
                  className={`focus-ring inline-flex items-center gap-1.5 rounded-t-lg px-4 py-2 font-heading text-[13px] font-medium transition ${
                    isSoon
                      ? "cursor-not-allowed text-ink/35"
                      : isActive
                        ? "bg-mist text-deep"
                        : "text-ink/50 hover:text-deep"
                  }`}
                >
                  {tab.label}
                  {isSoon && (
                    <span className="rounded-full bg-[#d9a73f] px-1.5 py-px font-heading text-[8px] font-bold uppercase tracking-wide text-[#3a2a06]">
                      Soon
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Hotels is the only tab with an in-place form; the others either
              route away (Holiday) or are disabled (Soon), so there is no
              "coming soon" panel to fall into. */}
          <HotelSearchBar variant="hero" />

          <div className="route-tag flex items-center justify-between border-t border-dashed border-deep/15 px-6 py-3 text-[11px] text-ink/40 sm:px-7">
            <span>CHALFIRR · VERIFIED STAYS</span>
            <span>NO HIDDEN FEES</span>
          </div>
        </div>
      </div>
    </section>
  );
}
