"use client";

import { useEffect } from "react";

/**
 * Fades elements marked with data-reveal="" in as they scroll into view.
 * Elements already on screen are left alone (no flash), and nothing is hidden
 * when JS is off or the visitor prefers reduced motion.
 */
export default function RevealOnScroll() {
  useEffect(() => {
    if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.setAttribute("data-reveal", "in");
          io.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.05 },
    );

    const scan = () => {
      // "wait" is included so a re-mounted observer (e.g. React Strict Mode) picks pending elements back up.
      document.querySelectorAll<HTMLElement>('[data-reveal=""], [data-reveal="wait"]').forEach((el) => {
        if (el.getAttribute("data-reveal") === "wait") {
          io.observe(el);
        } else if (el.getBoundingClientRect().top < window.innerHeight * 0.94) {
          el.setAttribute("data-reveal", "done");
        } else {
          el.setAttribute("data-reveal", "wait");
          io.observe(el);
        }
      });
    };

    scan();
    // Client-side navigation and filter changes render new sections; pick them up too.
    let frame = 0;
    const mo = new MutationObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(scan);
    });
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      cancelAnimationFrame(frame);
      mo.disconnect();
      io.disconnect();
    };
  }, []);

  return null;
}
