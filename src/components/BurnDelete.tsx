"use client";
import { useEffect, useRef, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/browser";

const HOLD_MS = 1400; // how long the button must be held
const BURN_MS = 2800; // how long the page takes to burn away

/** Smooth value noise, 0..1 */
function makeNoise(w: number, h: number, cells: number): Float32Array {
  const gw = cells + 2;
  const gh = Math.ceil((cells * h) / w) + 2;
  const g = new Float32Array(gw * gh);
  for (let i = 0; i < g.length; i++) g[i] = Math.random();
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const fx = (x / w) * cells;
      const fy = (y / w) * cells;
      const x0 = fx | 0;
      const y0 = fy | 0;
      let tx = fx - x0;
      let ty = fy - y0;
      tx = tx * tx * (3 - 2 * tx);
      ty = ty * ty * (3 - 2 * ty);
      const a = g[y0 * gw + x0];
      const b = g[y0 * gw + x0 + 1];
      const c = g[(y0 + 1) * gw + x0];
      const d = g[(y0 + 1) * gw + x0 + 1];
      out[y * w + x] = a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
    }
  }
  return out;
}

type Ember = { x: number; y: number; vx: number; vy: number; life: number; fade: number; size: number };

/**
 * "Hold to delete" from the prototype. Holding the button burns the whole page away.
 * live = true really deletes the signed-in account first; live = false is a demo.
 */
export default function BurnDelete({ live, getPassword }: { live: boolean; getPassword?: () => string }) {
  const holdRef = useRef<HTMLButtonElement>(null);
  const [error, setError] = useState("");
  // Read when the hold completes, so the latest typed password is used without restarting the effect
  const passwordRef = useRef(getPassword);
  passwordRef.current = getPassword;

  useEffect(() => {
    const hold = holdRef.current;
    const root = document.querySelector<HTMLElement>(".burn");
    const paper = root?.querySelector<HTMLElement>("[data-burn-paper]");
    const under = root?.querySelector<HTMLElement>("[data-burn-under]");
    const glow = root?.querySelector<HTMLCanvasElement>("[data-burn-glow]");
    const embers = root?.querySelector<HTMLCanvasElement>("[data-burn-embers]");
    if (!hold || !root || !paper || !under || !glow || !embers) return;
    const label = hold.querySelector("span") as HTMLSpanElement;
    const gctx = glow.getContext("2d");
    const ectx = embers.getContext("2d");
    const maskC = document.createElement("canvas");
    const mctx = maskC.getContext("2d");
    if (!gctx || !ectx || !mctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let p = 0;
    let holding = false;
    let last = 0;
    let raf = 0;
    let busy = false;
    let alive = true;

    const reset = () => {
      p = 0;
      hold.style.setProperty("--p", "0");
      label.textContent = "Hold to delete";
    };

    const finish = () => {
      root.dataset.state = "gone";
      paper.style.webkitMaskImage = paper.style.maskImage = "";
      paper.inert = true;
      under.inert = false;
      under.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
    };

    const burn = () => {
      // The screen underneath shows through as the page burns, so set its message first.
      const note = under.querySelector("p");
      if (note) note.textContent = live ? "Your account has been deleted." : "Demo only. Nothing was deleted.";
      root.dataset.state = "burning";
      if (reduce) {
        finish();
        return;
      }
      const R = root.getBoundingClientRect();
      const B = hold.getBoundingClientRect();
      const W = R.width;
      const H = R.height;
      const ox = B.left + B.width / 2 - R.left;
      const oy = B.top + B.height / 2 - R.top;
      const fw = W > 700 ? 320 : 200;
      const fh = Math.max(2, Math.round((fw * H) / W));
      const sx = W / fw;
      const sy = H / fh;
      const maxD = Math.max(Math.hypot(ox, oy), Math.hypot(W - ox, oy), Math.hypot(ox, H - oy), Math.hypot(W - ox, H - oy));
      const n1 = makeNoise(fw, fh, 5);
      const n2 = makeNoise(fw, fh, 14);
      const n3 = makeNoise(fw, fh, 40);
      const field = new Float32Array(fw * fh);
      const flick = new Float32Array(fw * fh);
      for (let y = 0; y < fh; y++) {
        for (let x = 0; x < fw; x++) {
          const i = y * fw + x;
          const d = Math.hypot((x + 0.5) * sx - ox, (y + 0.5) * sy - oy) / maxD;
          field[i] = d + (n1[i] - 0.5) * 0.34 + (n2[i] - 0.5) * 0.14 + (n3[i] - 0.5) * 0.05;
          flick[i] = n3[i] * 40;
        }
      }
      glow.width = maskC.width = fw;
      glow.height = maskC.height = fh;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      embers.width = W * dpr;
      embers.height = H * dpr;
      ectx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const gImg = gctx.createImageData(fw, fh);
      const mImg = mctx.createImageData(fw, fh);
      const g = gImg.data;
      const m = mImg.data;
      const parts: Ember[] = [];
      const start = performance.now();

      const frame = (now: number) => {
        if (!alive) return;
        const t = Math.min(1, (now - start) / BURN_MS);
        const T = -0.3 + Math.pow(t, 1.35) * 1.75;
        const time = now / 1000;
        for (let i = 0; i < field.length; i++) {
          const v = field[i] - T + Math.sin(time * 14 + flick[i]) * 0.006;
          const k = i * 4;
          let r = 0;
          let gg = 0;
          let b = 0;
          let a = 0;
          m[k + 3] = v < 0 ? 0 : 255;
          if (v < 0) {
            if (v > -0.05) {
              const f = 1 + v / 0.05;
              r = 255;
              gg = 110 + 60 * f;
              b = 30;
              a = f * f * 230;
            }
          } else if (v < 0.012) {
            r = 255;
            gg = 246;
            b = 220;
            a = 255;
          } else if (v < 0.04) {
            const q = (v - 0.012) / 0.028;
            r = 255 - 40 * q;
            gg = 200 - 110 * q;
            b = 80 - 50 * q;
            a = 255;
          } else if (v < 0.13) {
            const c = (v - 0.04) / 0.09;
            r = 60;
            gg = 14;
            b = 30;
            a = (1 - c) * (1 - c) * 240;
          }
          g[k] = r;
          g[k + 1] = gg;
          g[k + 2] = b;
          g[k + 3] = a;
        }
        gctx.putImageData(gImg, 0, 0);
        mctx.putImageData(mImg, 0, 0);
        if (root.dataset.state === "burning") {
          const url = "url(" + maskC.toDataURL() + ")";
          paper.style.webkitMaskImage = url;
          paper.style.maskImage = url;
        }

        // embers lift off the burning edge
        if (t < 1) {
          for (let s = 0; s < 60 && parts.length < 320; s++) {
            const j = (Math.random() * field.length) | 0;
            const vv = field[j] - T;
            if (vv > 0 && vv < 0.04) {
              parts.push({
                x: ((j % fw) + 0.5) * sx,
                y: (((j / fw) | 0) + 0.5) * sy,
                vx: (Math.random() - 0.5) * 1.4,
                vy: -(0.6 + Math.random() * 2.4),
                life: 1,
                fade: 0.012 + Math.random() * 0.022,
                size: 0.8 + Math.random() * 2.2,
              });
            }
          }
        }
        ectx.clearRect(0, 0, W, H);
        ectx.globalCompositeOperation = "lighter";
        for (let n = parts.length - 1; n >= 0; n--) {
          const e = parts[n];
          e.x += e.vx + Math.sin(time * 6 + n) * 0.4;
          e.y += e.vy;
          e.vy -= 0.01;
          e.life -= e.fade;
          if (e.life <= 0) {
            parts.splice(n, 1);
            continue;
          }
          ectx.fillStyle = `rgba(255,${(150 + 90 * e.life) | 0},${(40 + 120 * e.life * e.life) | 0},${e.life})`;
          ectx.beginPath();
          ectx.arc(e.x, e.y, e.size * (0.5 + e.life * 0.5), 0, 6.283);
          ectx.fill();
        }
        if (t >= 1 && root.dataset.state === "burning") finish();
        if (t < 1 || parts.length) requestAnimationFrame(frame);
        else {
          gctx.clearRect(0, 0, fw, fh);
          ectx.clearRect(0, 0, W, H);
        }
      };
      requestAnimationFrame(frame);
    };

    const ignite = async () => {
      raf = 0;
      if (busy) return;
      busy = true;
      setError("");
      if (live) {
        label.textContent = "Deleting…";
        try {
          const res = await fetch("/api/account/delete", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ password: passwordRef.current?.() ?? "" }),
          });
          if (res.status === 403) {
            busy = false;
            reset();
            setError("Incorrect password. Your account was not deleted.");
            return;
          }
          if (res.status === 429) {
            busy = false;
            reset();
            setError("Too many tries. Please wait 10 minutes and try again.");
            return;
          }
          if (!res.ok) throw new Error(String(res.status));
          await supabaseBrowser().auth.signOut({ scope: "local" }).catch(() => undefined);
        } catch {
          busy = false;
          reset();
          setError("We could not delete your account. Please try again or contact us.");
          return;
        }
      }
      if (alive) burn();
    };

    const tick = (now: number) => {
      const dt = now - last;
      last = now;
      p += holding ? dt / HOLD_MS : -dt / 350;
      p = Math.max(0, Math.min(1, p));
      hold.style.setProperty("--p", String(p));
      label.textContent = p > 0.02 && holding ? "Keep holding…" : "Hold to delete";
      if (p >= 1) {
        holding = false;
        void ignite();
        return;
      }
      raf = p > 0 || holding ? requestAnimationFrame(tick) : 0;
    };
    const press = () => {
      if (root.dataset.state !== "idle" || busy) return;
      if (passwordRef.current && !passwordRef.current().trim()) {
        setError("Enter your password first.");
        return;
      }
      setError("");
      holding = true;
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };
    const release = () => {
      holding = false;
    };
    const onDown = (e: PointerEvent) => {
      if (e.button === 0) {
        hold.setPointerCapture(e.pointerId);
        press();
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.key === " " || e.key === "Enter") && !e.repeat) {
        e.preventDefault();
        press();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "Enter") release();
    };
    const noMenu = (e: Event) => e.preventDefault();
    const releaseEvents = ["pointerup", "pointercancel", "lostpointercapture", "blur"];

    hold.addEventListener("pointerdown", onDown);
    releaseEvents.forEach((n) => hold.addEventListener(n, release));
    hold.addEventListener("contextmenu", noMenu);
    hold.addEventListener("keydown", onKeyDown);
    hold.addEventListener("keyup", onKeyUp);
    return () => {
      alive = false;
      if (raf) cancelAnimationFrame(raf);
      hold.removeEventListener("pointerdown", onDown);
      releaseEvents.forEach((n) => hold.removeEventListener(n, release));
      hold.removeEventListener("contextmenu", noMenu);
      hold.removeEventListener("keydown", onKeyDown);
      hold.removeEventListener("keyup", onKeyUp);
    };
  }, [live]);

  return (
    <>
      <button type="button" className="burn-hold" ref={holdRef}>
        <span>Hold to delete</span>
      </button>
      <p className="hint">Let go early to cancel.</p>
      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : null}
    </>
  );
}
