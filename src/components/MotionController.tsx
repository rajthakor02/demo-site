"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

type ParallaxNode = {
  el: HTMLElement;
  measureEl: HTMLElement;
  speed: number;
  rotate?: number;
  scaleBase?: number;
  desktopOnly?: boolean;
  currentP: number;
  targetP: number;
};

const REVEAL_SELECTOR = [
  ".lm-marquee-section",
  ".lm-collage-anchor h2",
  ".lm-glass-card",
  ".lm-glass-widget",
  ".lm-glass-pill-float",
  ".lm-manifesto-section h2",
  ".lm-foundation-canvas",
  ".lm-foundation-row",
  ".lm-foundation-copy h2",
  ".lm-stepper-list",
  ".lm-teams-head h2",
  ".lm-pill-tabs",
  ".lm-product-card",
  ".lm-teams-foot",
  ".lm-updates-head",
  ".lm-update-card",
  ".lm-future-top-head",
  ".lm-future-shell",
  ".lm-future-podium",
  ".lm-future-rail",
  ".lm-future-rail-item",
  ".lm-closing-emblem",
  ".lm-closing-section h2",
  ".lm-closing-actions",
  ".lm-footer-grid > *",
  ".lm-footer-bottom",
  ".ns-dir-card",
  ".ns-why-card",
  ".ns-account-card",
].join(", ");

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function collectParallaxNodes(isHome: boolean): ParallaxNode[] {
  if (!isHome) return [];
  const specs: Array<{
    selector: string;
    speed: number | ((idx: number) => number);
    rotate?: number;
    scaleBase?: number;
    desktopOnly?: boolean;
    measureClosest?: string;
  }> = [
    { selector: ".lm-marquee-container", speed: -14 },
    { selector: ".lm-collage-anchor h2", speed: -28 },
    { selector: ".lm-pos-1", speed: -40, desktopOnly: true },
    { selector: ".lm-pos-2", speed: 30, desktopOnly: true },
    { selector: ".lm-pos-3", speed: -54, desktopOnly: true },
    { selector: ".lm-pos-4", speed: -34, desktopOnly: true },
    { selector: ".lm-pos-5", speed: 24, desktopOnly: true },
    { selector: ".lm-pos-6", speed: -28, desktopOnly: true },
    { selector: ".lm-pos-7", speed: -44, desktopOnly: true },
    { selector: ".lm-manifesto-globe", speed: -32, rotate: 30 },
    { selector: ".lm-manifesto-section h2", speed: -16 },
    { selector: ".lm-foundation-canvas", speed: 22, desktopOnly: true },
    { selector: ".lm-foundation-copy", speed: -18, desktopOnly: true },
    {
      selector: ".lm-teams-section .lm-product-card",
      speed: idx => {
        const mod = idx % 4;
        return mod === 0 ? -10 : mod === 1 ? -22 : mod === 2 ? -14 : -26;
      },
      desktopOnly: true,
    },
    {
      selector: ".lm-update-card",
      speed: idx => (idx === 0 ? -12 : idx === 1 ? -30 : -16),
      desktopOnly: true,
    },
    {
      selector: ".lm-update-media img",
      speed: 24,
      scaleBase: 1.09,
      measureClosest: ".lm-update-card",
    },
    { selector: ".lm-future-shell", speed: -10 },
    { selector: ".lm-future-podium", speed: 14, desktopOnly: true },
    { selector: ".lm-future-rail", speed: -14, desktopOnly: true },
    { selector: ".lm-closing-emblem", speed: -26, rotate: 18 },
    { selector: ".lm-closing-section h2", speed: -14 },
    { selector: ".lm-closing-actions", speed: -8 },
    { selector: ".lm-footer-grid", speed: -10 },
  ];

  const nodes: ParallaxNode[] = [];
  for (const spec of specs) {
    const matches = Array.from(document.querySelectorAll<HTMLElement>(spec.selector));
    matches.forEach((el, idx) => {
      const measureEl = (spec.measureClosest ? el.closest<HTMLElement>(spec.measureClosest) : el) ?? el;
      nodes.push({
        el,
        measureEl,
        speed: typeof spec.speed === "function" ? spec.speed(idx) : spec.speed,
        rotate: spec.rotate,
        scaleBase: spec.scaleBase,
        desktopOnly: spec.desktopOnly,
        currentP: 0,
        targetP: 0,
      });
    });
  }
  return nodes;
}

export default function MotionController() {
  const pathname = usePathname();

  useEffect(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const progressEl = document.getElementById("vg-scroll-progress");
    const isHome = pathname === "/";

    const getRatio = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      return clamp(window.scrollY / maxScroll, 0, 1);
    };

    const drawProgress = (ratio: number) => {
      if (progressEl) progressEl.style.transform = `scaleX(${ratio.toFixed(4)})`;
    };

    if (prefersReduced) {
      drawProgress(getRatio());
      const onReducedScroll = () => drawProgress(getRatio());
      window.addEventListener("scroll", onReducedScroll, { passive: true });
      window.addEventListener("resize", onReducedScroll, { passive: true });
      return () => {
        window.removeEventListener("scroll", onReducedScroll);
        window.removeEventListener("resize", onReducedScroll);
      };
    }

    let parallaxNodes = collectParallaxNodes(isHome);
    let currentRatio = getRatio();
    let targetRatio = currentRatio;
    let lastTime = performance.now();
    let rafId = 0;

    const measureTargets = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      targetRatio = getRatio();

      for (const node of parallaxNodes) {
        if (node.desktopOnly && vw <= 1024) {
          node.targetP = 0;
          continue;
        }
        const rect = node.measureEl.getBoundingClientRect();
        const centerY = rect.top + rect.height * 0.5;
        node.targetP = clamp((centerY - vh * 0.5) / (vh * 0.78), -1, 1);
      }
    };

    const applyParallax = () => {
      for (const node of parallaxNodes) {
        const y = node.currentP * node.speed;
        if (Math.abs(y) < 0.05 && !node.rotate && !node.scaleBase) {
          node.el.style.translate = "none";
          continue;
        }
        node.el.style.translate = `0 ${y.toFixed(2)}px`;
        if (node.rotate) {
          node.el.style.rotate = `${(node.currentP * node.rotate).toFixed(2)}deg`;
        }
        if (node.scaleBase) {
          node.el.style.scale = String(node.scaleBase);
        }
      }
    };

    const snapInitialParallax = () => {
      measureTargets();
      for (const node of parallaxNodes) {
        node.currentP = node.targetP;
      }
      applyParallax();
      drawProgress(currentRatio);
    };

    const tick = (now: number) => {
      const dt = clamp((now - lastTime) / 1000, 0.001, 0.05);
      lastTime = now;
      measureTargets();

      const progressAlpha = 1 - Math.exp(-10 * dt);
      const lazyAlpha = 1 - Math.exp(-5.4 * dt);

      currentRatio += (targetRatio - currentRatio) * progressAlpha;
      let moving = Math.abs(targetRatio - currentRatio) > 0.0004;

      for (const node of parallaxNodes) {
        node.currentP += (node.targetP - node.currentP) * lazyAlpha;
        if (Math.abs(node.targetP - node.currentP) > 0.0008) {
          moving = true;
        } else {
          node.currentP = node.targetP;
        }
      }

      if (!moving) {
        currentRatio = targetRatio;
        drawProgress(currentRatio);
        applyParallax();
        rafId = 0;
        return;
      }

      drawProgress(currentRatio);
      applyParallax();
      rafId = window.requestAnimationFrame(tick);
    };

    const scheduleTick = () => {
      if (rafId) return;
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(tick);
    };

    snapInitialParallax();
    window.addEventListener("scroll", scheduleTick, { passive: true });
    window.addEventListener("resize", snapInitialParallax, { passive: true });

    const animated = new WeakSet<HTMLElement>();

    const animateCard = (el: HTMLElement, index: number) => {
      if (animated.has(el)) return;
      animated.add(el);
      const delay = Math.min(360, (index % 5) * 75);
      el.animate(
        [
          { opacity: 0, transform: "translateY(32px) scale(0.98)" },
          { opacity: 1, transform: "translateY(0) scale(1)" },
        ],
        {
          duration: 840,
          delay,
          easing: "cubic-bezier(0.16, 1, 0.3, 1)",
          fill: "backwards",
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
      { threshold: 0.08, rootMargin: "0px 0px -24px 0px" }
    );

    const observeTargets = () => {
      const targets = Array.from(document.querySelectorAll<HTMLElement>(REVEAL_SELECTOR));
      targets.forEach((el, idx) => {
        if (animated.has(el)) return;
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.94) animateCard(el, idx);
        else observer.observe(el);
      });
    };

    observeTargets();

    // Re-run reveal & parallax targets when homepage category pill tabs switch cards
    const catalogGrid = document.getElementById("catalog-grid");
    const domObserver = catalogGrid
      ? new MutationObserver(() => {
          parallaxNodes = collectParallaxNodes(isHome);
          snapInitialParallax();
          observeTargets();
        })
      : null;
    if (catalogGrid && domObserver) {
      domObserver.observe(catalogGrid, { childList: true, subtree: true });
    }

    return () => {
      observer.disconnect();
      domObserver?.disconnect();
      window.removeEventListener("scroll", scheduleTick);
      window.removeEventListener("resize", snapInitialParallax);
      for (const node of parallaxNodes) {
        node.el.style.translate = "";
        node.el.style.rotate = "";
        node.el.style.scale = "";
      }
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [pathname]);

  return null;
}
