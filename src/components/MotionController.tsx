"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

export default function MotionController() {
  const pathname = usePathname();

  useEffect(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const progressEl = document.getElementById("vg-scroll-progress");

    const updateScrollProgress = () => {
      if (!progressEl) return;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      progressEl.style.transform = `scaleX(${ratio.toFixed(4)})`;
    };

    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        updateScrollProgress();
        rafId = 0;
      });
    };

    updateScrollProgress();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", updateScrollProgress, { passive: true });

    if (prefersReduced) {
      return () => {
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", updateScrollProgress);
        if (rafId) window.cancelAnimationFrame(rafId);
      };
    }

    const revealTargets = Array.from(
      document.querySelectorAll<HTMLElement>(
        ".lm-product-card, .lm-update-card, .lm-glass-card, .lm-glass-widget, .lm-glass-pill-float, .lm-manifesto-section, .lm-foundation-canvas, .ns-dir-card, .ns-why-card, .ns-account-card"
      )
    );

    const animated = new WeakSet<HTMLElement>();

    const animateCard = (el: HTMLElement, index: number) => {
      if (animated.has(el)) return;
      animated.add(el);
      const delay = Math.min(260, (index % 4) * 60);
      el.animate(
        [
          { opacity: 0, transform: "translateY(18px)" },
          { opacity: 1, transform: "translateY(0)" },
        ],
        {
          duration: 540,
          delay,
          easing: "cubic-bezier(0.16, 1, 0.3, 1)",
          fill: "both",
        }
      );
    };

    const observer = new IntersectionObserver(
      entries => {
        let batchIndex = 0;
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          animateCard(entry.target as HTMLElement, batchIndex++);
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.1, rootMargin: "0px 0px -20px 0px" }
    );

    revealTargets.forEach((el, idx) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.92) animateCard(el, idx);
      else observer.observe(el);
    });

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", updateScrollProgress);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [pathname]);

  return null;
}
