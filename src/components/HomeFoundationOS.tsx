"use client";
import { useState } from "react";
import Link from "next/link";

type DeptSummary = {
  _id: string;
  name: string;
  slug: string;
  productCount?: number;
};

const PILLARS = [
  {
    title: "Centralized PPE Catalog",
    body: "Organize helmets, footwear, gloves, harnesses, and respirators into structured departments and subcategories.",
  },
  {
    title: "Standards Transparency",
    body: "Every listing displays technical specifications and EN, ANSI, or IS compliance tags—flagging missing data clearly.",
  },
  {
    title: "Real-Time Stock & Cart",
    body: "Cart lines and demo checkout read live MongoDB stock and INR pricing atomically to prevent overselling.",
  },
];

export default function HomeFoundationOS({ categories }: { categories: DeptSummary[] }) {
  const [activeIndex, setActiveIndex] = useState(0);

  return (
    <section className="lm-section lm-foundation-section">
      <div className="lm-two-col">
        <div className="lm-foundation-canvas">
          <div className="lm-foundation-card">
            <div className="lm-foundation-card-head">
              <span>Catalog Departments</span>
              <span aria-hidden="true">•••</span>
            </div>
            <div className="lm-foundation-rows">
              {categories.slice(0, 5).map(category => (
                <Link key={category._id} href={`/categories/${category.slug}`} className="lm-foundation-row">
                  <span className="lm-foundation-dot" aria-hidden="true">
                    ◫
                  </span>
                  <span className="lm-foundation-name">{category.name}</span>
                  <small>{category.productCount ?? 0} SKUs</small>
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="lm-foundation-copy">
          <h2>The dependable foundation for worksite safety.</h2>
          <div className="lm-stepper-list">
            <div
              className="lm-stepper-indicator"
              style={{ transform: `translateY(${activeIndex * 100}%)` }}
              aria-hidden="true"
            />
            {PILLARS.map((pillar, idx) => (
              <button
                key={pillar.title}
                type="button"
                className={`lm-stepper-item ${activeIndex === idx ? "is-active" : ""}`}
                onClick={() => setActiveIndex(idx)}
                onMouseEnter={() => setActiveIndex(idx)}
              >
                <h3>{pillar.title}</h3>
                <p>{pillar.body}</p>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
