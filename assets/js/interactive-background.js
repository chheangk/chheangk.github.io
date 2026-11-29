/* Decorative, dependency-free network background for the standard al-folio pages. */
(() => {
  "use strict";

  const start = () => {
    if (document.getElementById("interactive-network-background")) return;
    const canvas = document.createElement("canvas");
    canvas.id = "interactive-network-background";
    canvas.setAttribute("aria-hidden", "true");
    Object.assign(canvas.style, {
      position: "fixed",
      inset: "0",
      width: "100%",
      height: "100%",
      pointerEvents: "none",
      zIndex: "-1",
    });
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Keep the canvas above the body background and below the site's content.
    document.body.style.isolation = "isolate";
    document.body.prepend(canvas);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const scheme = window.matchMedia("(prefers-color-scheme: dark)");
    const pointer = { x: -1000, y: -1000, active: false };
    let width = 0;
    let height = 0;
    let points = [];
    let raf = 0;
    let lastFrame = 0;
    let rgb = "65, 110, 160";
    let dark = false;

    function palette() {
      const theme = document.documentElement.getAttribute("data-theme");
      dark = theme ? theme === "dark" : scheme.matches;
      rgb = dark ? "125, 175, 230" : "65, 110, 160";
    }

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.max(18, Math.min(72, Math.round((width * height) / 23000)));
      points = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.42,
        vy: (Math.random() - 0.5) * 0.42,
        r: 1 + Math.random() * 0.8,
      }));
      draw(0);
    }

    function link(a, b, strength) {
      ctx.strokeStyle = "rgba(" + rgb + "," + strength + ")";
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    function draw(step) {
      ctx.clearRect(0, 0, width, height);
      ctx.lineWidth = 0.8;
      const range = 125;
      const cursorRange = 165;
      for (const p of points) {
        p.x += p.vx * step;
        p.y += p.vy * step;
        if (p.x < 0 || p.x > width) p.vx *= -1;
        if (p.y < 0 || p.y > height) p.vy *= -1;
        p.x = Math.max(0, Math.min(width, p.x));
        p.y = Math.max(0, Math.min(height, p.y));
      }
      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        for (let j = i + 1; j < points.length; j++) {
          const q = points[j];
          const distance = Math.hypot(p.x - q.x, p.y - q.y);
          if (distance < range) link(p, q, (dark ? 0.19 : 0.14) * (1 - distance / range));
        }
        let glow = 0;
        if (pointer.active && !reduced.matches && finePointer.matches) {
          const distance = Math.hypot(p.x - pointer.x, p.y - pointer.y);
          if (distance < cursorRange) {
            glow = 1 - distance / cursorRange;
            link(p, pointer, 0.24 * glow);
          }
        }
        ctx.fillStyle = "rgba(" + rgb + "," + ((dark ? 0.30 : 0.22) + glow * 0.24) + ")";
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r + glow * 0.8, 0, 2 * Math.PI);
        ctx.fill();
      }
    }

    function animate(now) {
      raf = 0;
      if (document.hidden || reduced.matches || !finePointer.matches) return;
      if (now - lastFrame >= 1000 / 30) {
        draw(lastFrame ? Math.min((now - lastFrame) / 16.67, 3) : 1);
        lastFrame = now;
      }
      raf = requestAnimationFrame(animate);
    }

    function sync() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      lastFrame = 0;
      palette();
      if (document.hidden || reduced.matches || !finePointer.matches) {
        pointer.active = false;
        draw(0);
      } else {
        raf = requestAnimationFrame(animate);
      }
    }

    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("pointermove", (event) => {
      if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.active = true;
    }, { passive: true });
    document.documentElement.addEventListener("pointerleave", () => { pointer.active = false; });
    window.addEventListener("blur", () => { pointer.active = false; });
    document.addEventListener("visibilitychange", sync);
    reduced.addEventListener("change", sync);
    finePointer.addEventListener("change", sync);
    scheme.addEventListener("change", sync);
    new MutationObserver(sync).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    palette();
    resize();
    sync();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
