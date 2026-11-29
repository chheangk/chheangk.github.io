/* Interactive decorative network background for al-folio. */
(() => {
  "use strict";
  function start() {
    if (document.getElementById("interactive-network-background")) return;
    const canvas = document.createElement("canvas");
    canvas.id = "interactive-network-background";
    canvas.setAttribute("aria-hidden", "true");
    Object.assign(canvas.style, { position: "fixed", inset: "0", width: "100%", height: "100%", pointerEvents: "none", zIndex: "0" });
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    document.body.style.isolation = "isolate";
    document.body.prepend(canvas);
    const main = document.querySelector('[role="main"]');
    if (main && getComputedStyle(main).position === "static") main.style.position = "relative";
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const scheme = matchMedia("(prefers-color-scheme: dark)");
    let override = null;
    try { const saved = localStorage.getItem("network-motion"); if (saved === "on" || saved === "off") override = saved === "on"; } catch (_) {}
    const playing = () => override === null ? !reduced.matches : override;
    const button = document.createElement("button");
    button.type = "button";
    Object.assign(button.style, { position: "fixed", bottom: "55px", left: "12px", zIndex: "1000", padding: "5px 9px", border: "1px solid #8995a2", borderRadius: "5px", font: "12px system-ui, sans-serif", cursor: "pointer", color: "var(--global-text-color, #333)", background: "var(--global-bg-color, #fff)" });
    document.body.append(button);
    let w = 0, h = 0, points = [], timer = null, previous = 0;
    const pointer = { x: 0, y: 0, active: false };
    let dark = false, rgb = "65,110,160";
    function palette() {
      const theme = document.documentElement.getAttribute("data-theme");
      dark = theme ? theme === "dark" : scheme.matches;
      rgb = dark ? "125,175,230" : "65,110,160";
    }
    function resize() {
      w = innerWidth; h = innerHeight;
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.max(25, Math.min(100, Math.round(w * h / 14500)));
      points = Array.from({ length: count }, () => ({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - .5) * 1.35, vy: (Math.random() - .5) * 1.35, r: 1.2 + Math.random() * .8 }));
      draw(0);
    }
    function line(a, b, alpha) {
      ctx.strokeStyle = "rgba(" + rgb + "," + alpha + ")";
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    function draw(step) {
      ctx.clearRect(0, 0, w, h); ctx.lineWidth = .85;
      const reach = 230, range = 150;
      for (const p of points) {
        if (pointer.active && playing()) {
          const dx = pointer.x - p.x, dy = pointer.y - p.y, d = Math.hypot(dx, dy);
          if (d > 1 && d < reach) { const force = (1 - d / reach) * 1.6 * step; p.x += dx / d * force; p.y += dy / d * force; }
        }
        p.x += p.vx * step; p.y += p.vy * step;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;
        p.x = Math.max(0, Math.min(w, p.x)); p.y = Math.max(0, Math.min(h, p.y));
      }
      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        for (let j = i + 1; j < points.length; j++) {
          const q = points[j], d = Math.hypot(p.x - q.x, p.y - q.y);
          if (d < range) line(p, q, (dark ? .33 : .26) * (1 - d / range));
        }
        let glow = 0;
        if (pointer.active && playing()) {
          const d = Math.hypot(p.x - pointer.x, p.y - pointer.y);
          if (d < reach) { glow = 1 - d / reach; line(p, pointer, .65 * glow); }
        }
        ctx.fillStyle = "rgba(" + rgb + "," + ((dark ? .46 : .38) + glow * .4) + ")";
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r + glow * 1.6, 0, 2 * Math.PI); ctx.fill();
      }
    }
    function tick() {
      if (document.hidden || !playing()) return;
      const now = performance.now();
      draw(Math.min(3, (now - previous) / 16.67)); previous = now;
    }
    function sync() {
      if (timer !== null) clearInterval(timer);
      timer = null; palette();
      button.textContent = playing() ? "Pause background" : "Play background";
      canvas.dataset.motion = playing() ? "playing" : "paused";
      if (!playing()) pointer.active = false;
      draw(0);
      if (playing() && !document.hidden) { previous = performance.now(); timer = setInterval(tick, 33); }
    }
    button.addEventListener("click", () => {
      override = !playing();
      try { localStorage.setItem("network-motion", override ? "on" : "off"); } catch (_) {}
      sync();
    });
    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("pointermove", (event) => {
      pointer.x = event.clientX; pointer.y = event.clientY; pointer.active = true;
      if (playing() && !document.hidden) { if (timer === null) sync(); draw(0); }
    }, { passive: true });
    function clearPointer() { pointer.active = false; if (playing()) draw(0); }
    document.documentElement.addEventListener("pointerleave", clearPointer);
    window.addEventListener("pointercancel", clearPointer);
    window.addEventListener("pointerup", (event) => { if (event.pointerType === "touch") clearPointer(); });
    window.addEventListener("blur", clearPointer);
    document.addEventListener("visibilitychange", sync);
    reduced.addEventListener("change", sync); scheme.addEventListener("change", sync);
    new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    palette(); resize(); sync();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
