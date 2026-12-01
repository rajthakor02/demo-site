"use client";
import { useEffect, useState } from "react";

export default function ThemeBannerToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
    const sync = () => {
      window.setTimeout(() => {
        setDark(document.documentElement.classList.contains("dark"));
      }, 0);
    };
    window.addEventListener("northstar:toggle-theme", sync);
    return () => window.removeEventListener("northstar:toggle-theme", sync);
  }, []);

  return (
    <section className="vg-theme-banner-wrap">
      <div className="vg-theme-banner">
        <div className="vg-theme-banner-left">
          <div className="vg-theme-icon" aria-hidden="true">
            ☾
          </div>
          <div>
            <h3>Switching From Procurement Desk To Low-Light Night Shift?</h3>
            <p>
              Toggle Field High-Vis Mode to optimize contrast on dark job-site tablets and low-light industrial
              displays.
            </p>
          </div>
        </div>
        <button
          type="button"
          className="vg-theme-banner-btn"
          onClick={() => window.dispatchEvent(new Event("northstar:toggle-theme"))}
        >
          <span aria-hidden="true">◐</span>
          <span>{dark ? "Switch to Day Light Mode" : "Toggle High-Vis / Dark View"}</span>
        </button>
      </div>
    </section>
  );
}
