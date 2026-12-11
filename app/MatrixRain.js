"use client";

import { useEffect, useRef } from "react";

const CHARS =
  "アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワン0123456789ABCDEF<>/{}[]=+*";
const FONT = 16;
const GREEN = "#00ff41";
const HEAD = "#d6ffd6";
const RIPPLE_MAX = 260;

const randChar = () => CHARS[Math.floor(Math.random() * CHARS.length)];

export default function MatrixRain() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const frameMs = reduced ? 120 : 33;

    let w = 0;
    let h = 0;
    let cols = 0;
    let drops = [];
    let speeds = [];
    let ripples = [];
    let raf = 0;
    let last = 0;

    const newSpeed = () => 0.4 + Math.random() * 0.6;

    function resize() {
      const dpr = window.devicePixelRatio || 1;
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, w, h);
      cols = Math.ceil(w / FONT);
      drops = Array.from({ length: cols }, () => -Math.random() * (h / FONT));
      speeds = Array.from({ length: cols }, newSpeed);
    }

    function drawRain() {
      for (let i = 0; i < cols; i++) {
        const prev = Math.floor(drops[i]);
        drops[i] += speeds[i];
        const row = Math.floor(drops[i]);
        if (row === prev) continue;

        const x = i * FONT;
        // Turn the old head into a green trail character.
        if (prev >= 0) {
          ctx.fillStyle = "#000";
          ctx.fillRect(x, prev * FONT, FONT, FONT);
          ctx.fillStyle = GREEN;
          ctx.fillText(randChar(), x, prev * FONT);
        }
        // Draw the new bright head.
        if (row >= 0) {
          ctx.fillStyle = HEAD;
          ctx.fillText(randChar(), x, row * FONT);
        }
        // Once off-screen, occasionally restart from the top.
        if (row * FONT > h && Math.random() > 0.975) {
          drops[i] = -Math.random() * 20;
          speeds[i] = newSpeed();
        }
      }
    }

    function drawRipples() {
      ripples = ripples.filter((r) => r.r < RIPPLE_MAX);
      for (const rp of ripples) {
        rp.r += 9;
        const alpha = 1 - rp.r / RIPPLE_MAX;
        const count = Math.max(8, Math.floor((2 * Math.PI * rp.r) / FONT));
        ctx.fillStyle = `rgba(180, 255, 180, ${alpha})`;
        for (let k = 0; k < count; k++) {
          const a = (k / count) * Math.PI * 2;
          ctx.fillText(randChar(), rp.x + Math.cos(a) * rp.r, rp.y + Math.sin(a) * rp.r);
        }
      }
    }

    function frame(t) {
      raf = requestAnimationFrame(frame);
      if (t - last < frameMs) return;
      last = t;

      // Translucent black fill leaves fading trails.
      ctx.fillStyle = "rgba(0, 0, 0, 0.08)";
      ctx.fillRect(0, 0, w, h);
      ctx.font = `${FONT}px monospace`;
      ctx.textBaseline = "top";

      drawRain();
      drawRipples();
    }

    function onPointerDown(e) {
      ripples.push({ x: e.clientX, y: e.clientY, r: 0 });
      // Restart the nearby columns from the click point, falling fast.
      const c = Math.floor(e.clientX / FONT);
      const row = Math.floor(e.clientY / FONT);
      for (let i = c - 6; i <= c + 6; i++) {
        if (i < 0 || i >= cols) continue;
        drops[i] = row - Math.random() * 3;
        speeds[i] = 1 + Math.random();
      }
    }

    resize();
    raf = requestAnimationFrame(frame);
    window.addEventListener("resize", resize);
    window.addEventListener("pointerdown", onPointerDown);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointerdown", onPointerDown);
    };
  }, []);

  return <canvas ref={canvasRef} className="matrix-canvas" aria-hidden="true" />;
}
