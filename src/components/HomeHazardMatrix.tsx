"use client";
import { useState } from "react";
import Link from "next/link";
import CatalogImage from "@/components/CatalogImage";
import { getCategoryImage } from "@/lib/format";

type MatrixCategory = {
  _id: string;
  name: string;
  slug: string;
  description: string;
  image?: string;
  productCount?: number;
};

const GROUPS = [
  { id: "all", label: "All Departments" },
  { id: "head-eye", label: "Head & Eye" },
  { id: "fall-height", label: "Fall & Height" },
  { id: "hand-foot", label: "Hand & Foot" },
  { id: "respiratory", label: "Respiratory & Gas" },
  { id: "electrical-fire", label: "Electrical, Fire & Spill" },
];

const SLUG_TO_GROUP: Record<string, string> = {
  "head-protection": "head-eye",
  "eye-face-protection": "head-eye",
  "eye-protection": "head-eye",
  "hearing-protection": "head-eye",
  "fall-protection": "fall-height",
  "fall-arrest-harnesses": "fall-height",
  lanyards: "fall-height",
  "anchor-points": "fall-height",
  "safety-netting": "fall-height",
  "hand-protection": "hand-foot",
  gloves: "hand-foot",
  "foot-protection": "hand-foot",
  "high-visibility-clothing": "hand-foot",
  "hi-vis-clothing": "hand-foot",
  "respiratory-protection": "respiratory",
  "gas-detection-monitoring": "respiratory",
  "chemical-protection": "respiratory",
  "fire-safety-equipment": "electrical-fire",
  "first-aid-emergency": "electrical-fire",
  "road-traffic-safety": "electrical-fire",
  "lockout-tagout": "electrical-fire",
  "electrical-safety": "electrical-fire",
  "spill-control-containment": "electrical-fire",
  "site-signage": "electrical-fire",
};

const SLUG_BADGES: Record<string, { code: string; detail: string; icon: string }> = {
  "head-protection": { code: "EN 397 / Z89.1", detail: "Industrial helmet shell impact & electrical insulation ratings.", icon: "⛑" },
  "foot-protection": { code: "EN ISO 20345", detail: "Steel/composite toe & slip-resistant worksite footwear.", icon: "🥾" },
  "hand-protection": { code: "EN 388 / CUT", detail: "Mechanical abrasion, blade cut, chemical & impact glove ratings.", icon: "🧤" },
  "eye-face-protection": { code: "EN 166 / Z87+", detail: "High-velocity impact lenses, goggles & arc/chemical shields.", icon: "🥽" },
  "high-visibility-clothing": { code: "EN ISO 20471", detail: "High-visibility garments and reflective bands for site zones.", icon: "🦺" },
  "respiratory-protection": { code: "EN 149 / P100", detail: "Particulate & organic vapor respirators and cartridge filters.", icon: "😷" },
  "hearing-protection": { code: "EN 352 SNR", detail: "Acoustic attenuation ear plugs and industrial ear muffs.", icon: "🎧" },
  "fall-protection": { code: "EN 361 / Z359", detail: "Full-body harnesses, shock-absorbing lanyards & anchor connectors.", icon: "🪢" },
  "fire-safety-equipment": { code: "IS / EN 3", detail: "Extinguishers, fire blankets, hose reels & evacuation signage.", icon: "🧯" },
  "first-aid-emergency": { code: "SITE TRAUMA", detail: "Worksite first-aid kits, eye wash stations & rescue supplies.", icon: "🩹" },
  "road-traffic-safety": { code: "TRAFFIC ZONE", detail: "Cones, barriers, reflective delineators & vehicle signage.", icon: "🚧" },
  "gas-detection-monitoring": { code: "ATEX / GAS", detail: "Single-gas and multi-gas atmospheric monitors & calibration.", icon: "📡" },
  "lockout-tagout": { code: "OSHA LOTO", detail: "Padlocks, hasps, valve lockouts & hazardous energy tags.", icon: "🔒" },
  "electrical-safety": { code: "IEC / NFPA", detail: "Insulating gloves, dielectric mats & arc-flash garments.", icon: "⚡" },
  "chemical-protection": { code: "EN 14605", detail: "Chemical protective suits, aprons, gloves & splash eyewear.", icon: "🧪" },
  "spill-control-containment": { code: "SPILL KIT", detail: "Absorbent pads, spill booms & drum containment bunds.", icon: "🛢" },
};

export default function HomeHazardMatrix({ categories }: { categories: MatrixCategory[] }) {
  const [selectedGroup, setSelectedGroup] = useState("all");
  const [highlighted, setHighlighted] = useState(false);

  function selectGroup(id: string) {
    setSelectedGroup(id);
    setHighlighted(true);
    window.setTimeout(() => setHighlighted(false), 750);
  }

  return (
    <section className="vg-matrix-section" id="matrix-filter-section">
      <div className="vg-section-wrap">
        <div className="vg-matrix-head">
          <div>
            <div className="vg-kicker-row">
              <span aria-hidden="true">⊞</span>
              <span>MATRIX FILTER</span>
            </div>
            <h2>Select Worksite Hazard &amp; Equipment Category</h2>
            <p>
              Filter active PPE departments dynamically from the catalog and inspect standard classifications before
              browsing SKUs.
            </p>
          </div>

          <div className="vg-industry-pills" role="group" aria-label="Filter departments by protection area">
            {GROUPS.map(group => (
              <button
                key={group.id}
                type="button"
                className={`vg-industry-pill ${selectedGroup === group.id ? "is-active" : ""}`}
                onClick={() => selectGroup(group.id)}
              >
                {group.label}
              </button>
            ))}
          </div>
        </div>

        <div className="vg-hazard-grid">
          {categories.slice(0, 10).map(category => {
            const group = SLUG_TO_GROUP[category.slug] ?? "electrical-fire";
            const isMatch = selectedGroup === "all" || selectedGroup === group;
            const badge = SLUG_BADGES[category.slug] ?? {
              code: "PPE SPEC",
              detail: "Catalog safety equipment department.",
              icon: "🛡",
            };

            return (
              <article
                key={category._id}
                className={`vg-hazard-card ${isMatch ? "is-match" : "is-dimmed"} ${
                  highlighted && isMatch && selectedGroup !== "all" ? "is-ringed" : ""
                }`}
              >
                <div>
                  <div className="vg-hazard-card-top">
                    <span className="vg-hazard-icon" aria-hidden="true">
                      {badge.icon}
                    </span>
                    <div className="vg-cert-pill" tabIndex={0}>
                      <span className="vg-cert-badge">{badge.code}</span>
                      <div className="vg-cert-tooltip" role="tooltip">
                        <strong>{badge.code}</strong>
                        <span>{badge.detail}</span>
                      </div>
                    </div>
                  </div>

                  <Link href={`/categories/${category.slug}`} className="vg-hazard-img">
                    <CatalogImage src={getCategoryImage(category.slug, category.image, 600)} alt={category.name} />
                  </Link>

                  <h3>
                    <Link href={`/categories/${category.slug}`}>{category.name}</Link>
                  </h3>
                  <p>{category.description}</p>
                </div>

                <Link href={`/categories/${category.slug}`} className="vg-hazard-link">
                  <span>Browse {category.productCount ?? 0} Products</span>
                  <span aria-hidden="true">›</span>
                </Link>
              </article>
            );
          })}
        </div>

        {categories.length > 10 && (
          <div className="vg-matrix-more">
            <Link href="/categories" className="vg-btn vg-btn-outline">
              View All {categories.length} Safety Departments →
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
