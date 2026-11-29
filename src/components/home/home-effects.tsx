"use client";

import { useEffect } from "react";

/**
 * Page-wide motion for the home page: scroll reveal, cursor glow, tilt,
 * ripple and parallax. Live sections stream in later, so new
 * elements are picked up with a MutationObserver.
 */
export function HomeEffects() {
  useEffect(() => {
    const root = document.documentElement;
    const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
    root.classList.add("fx");

    const reveal = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            reveal.unobserve(e.target);
          }
        }),
      { threshold: 0.14, rootMargin: "0px 0px -40px 0px" },
    );

    const bind = (scope: ParentNode) => {
      scope.querySelectorAll<HTMLElement>("[data-reveal]:not([data-fx])").forEach((el) => {
        el.dataset.fx = "1";
        reveal.observe(el);
      });
      scope.querySelectorAll<HTMLElement>(".glow-card:not([data-glow])").forEach((el) => {
        el.dataset.glow = "1";
        el.addEventListener("pointermove", (e) => {
          const r = el.getBoundingClientRect();
          el.style.setProperty("--mx", `${e.clientX - r.left}px`);
          el.style.setProperty("--my", `${e.clientY - r.top}px`);
        });
      });
      if (finePointer && !reduceMotion) {
        scope.querySelectorAll<HTMLElement>("[data-tilt]:not([data-tilt-on])").forEach((el) => {
          el.dataset.tiltOn = "1";
          const max = Number(el.dataset.tilt) || 6;
          el.addEventListener("pointermove", (e) => {
            const r = el.getBoundingClientRect();
            const x = (e.clientX - r.left) / r.width - 0.5;
            const y = (e.clientY - r.top) / r.height - 0.5;
            el.style.transform = `perspective(900px) rotateX(${(-y * max).toFixed(2)}deg) rotateY(${(x * max).toFixed(2)}deg) translateY(-4px)`;
          });
          el.addEventListener("pointerleave", () => (el.style.transform = ""));
        });
      }
      scope.querySelectorAll<HTMLElement>("[data-ripple]:not([data-ripple-on])").forEach((el) => {
        el.dataset.rippleOn = "1";
        el.addEventListener("pointerdown", (e) => {
          const r = el.getBoundingClientRect();
          const size = Math.max(r.width, r.height);
          const s = document.createElement("span");
          s.className = "ripple";
          s.style.width = s.style.height = `${size}px`;
          s.style.left = `${e.clientX - r.left - size / 2}px`;
          s.style.top = `${e.clientY - r.top - size / 2}px`;
          el.appendChild(s);
          setTimeout(() => s.remove(), 700);
        });
      });
    };
    bind(document);
    const mo = new MutationObserver(() => bind(document));
    mo.observe(document.body, { childList: true, subtree: true });

    const onScroll = () => {
      if (reduceMotion) return;
      document.querySelectorAll<HTMLElement>("[data-parallax]").forEach((img) => {
        const r = img.parentElement!.getBoundingClientRect();
        const p = Math.max(-1, Math.min(1, (r.top + r.height / 2 - innerHeight / 2) / innerHeight));
        img.style.transform = `translate3d(0, ${(p * -60).toFixed(1)}px, 0) scale(1.05)`;
      });
    };
    addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    return () => {
      root.classList.remove("fx");
      reveal.disconnect();
      mo.disconnect();
      removeEventListener("scroll", onScroll);
    };
  }, []);
  return null;
}
