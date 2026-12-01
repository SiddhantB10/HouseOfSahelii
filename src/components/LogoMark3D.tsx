"use client";
import { useEffect, useRef, useState } from "react";
import type { Material, Mesh, MeshStandardMaterial } from "three";

/**
 * The House of Sahelii arch-and-S in 3D rose gold (public/brand/logo-3d.glb, exported
 * from brand/logo_build.py). It tilts toward the cursor, spins when dragged or swiped,
 * and floats gently on its own. three.js loads only on the client, after the page;
 * until then (and wherever WebGL is missing) the still render shows instead.
 */
export default function LogoMark3D({ className = "" }: { className?: string }) {
  const mount = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const host = mount.current;
    if (!host) return;
    const probe = document.createElement("canvas");
    if (!(probe.getContext("webgl2") || probe.getContext("webgl"))) return;

    let disposed = false;
    let cleanup = () => {};

    void (async () => {
      const THREE = await import("three");
      const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
      const { MeshoptDecoder } = await import("three/examples/jsm/libs/meshopt_decoder.module.js");
      if (disposed) return;

      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.NeutralToneMapping;
      renderer.toneMappingExposure = 1.0;
      renderer.domElement.setAttribute("aria-hidden", "true");
      host.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const pmrem = new THREE.PMREMGenerator(renderer);
      // A small virtual photo studio for the metal to reflect: a dark wine room with
      // bright softbox strips, like the Blender render. Contrast is what makes metal shine.
      const studio = new THREE.Scene();
      const room = new THREE.Mesh(
        new THREE.SphereGeometry(10, 32, 16),
        new THREE.MeshBasicMaterial({ color: 0x2a0816, side: THREE.BackSide }),
      );
      studio.add(room);
      const softbox = (w: number, h: number, x: number, y: number, z: number, color: number, power: number) => {
        const m = new THREE.Mesh(
          new THREE.PlaneGeometry(w, h),
          new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }),
        );
        m.position.set(x, y, z);
        m.lookAt(0, 0, 0);
        studio.add(m);
      };
      softbox(5, 7, -6, 3, 5, 0xfff0e6, 5); // key, front left
      softbox(3, 6, 7, 1, 3, 0xffe2dc, 3); // fill, right
      softbox(10, 1.4, 0, 8, 1, 0xffffff, 4); // top strip
      softbox(1.4, 8, -6, 1, -6, 0xffb9ae, 3); // rims behind
      softbox(1.4, 8, 6, 1, -6, 0xffb9ae, 3);
      softbox(12, 6, 0, -2, 9, 0xffe9df, 2.2); // big card in front, lights flat faces
      const envTex = pmrem.fromScene(studio, 0.02).texture;
      scene.environment = envTex;
      studio.traverse((o) => {
        const mesh = o as Mesh;
        if (mesh.isMesh) {
          mesh.geometry.dispose();
          (mesh.material as Material).dispose();
        }
      });
      // Warm key and a blush rim so the metal reads rose gold, not copper or chrome
      const key = new THREE.DirectionalLight(0xfff1e8, 2.2);
      key.position.set(-3, 4, 5);
      const rim = new THREE.DirectionalLight(0xffc7c0, 1.6);
      rim.position.set(4, 2, -3);
      scene.add(key, rim);

      const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
      const pivot = new THREE.Group();
      scene.add(pivot);

      const loader = new GLTFLoader();
      loader.setMeshoptDecoder(MeshoptDecoder);
      const gltf = await loader.loadAsync("/brand/logo-3d.glb");
      if (disposed) {
        renderer.dispose();
        return;
      }
      const model = gltf.scene;
      model.traverse((o) => {
        const mesh = o as Mesh;
        if (mesh.isMesh) {
          const m = mesh.material as MeshStandardMaterial;
          m.envMapIntensity = 1.0;
          m.roughness = 0.12;
        }
      });
      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());
      model.position.sub(box.getCenter(new THREE.Vector3()));
      pivot.add(model);
      if (!reduced) {
        pivot.rotation.y = -1.6; // starts turned away; the loop eases it round to face forward
        pivot.rotation.x = 0.25;
      }

      const fit = () => {
        const w = host.clientWidth;
        const h = host.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        // Fit the logo's height (with room for the tilt), or its width on narrow boxes
        const vFov = THREE.MathUtils.degToRad(camera.fov);
        const distH = (size.y * 1.18) / 2 / Math.tan(vFov / 2);
        const distW = (size.x * 1.35) / 2 / Math.tan(vFov / 2) / camera.aspect;
        camera.position.set(0, 0, Math.max(distH, distW));
        camera.lookAt(0, 0, 0);
        camera.updateProjectionMatrix();
      };
      fit();
      const ro = new ResizeObserver(fit);
      ro.observe(host);

      // ---- interaction ----
      const target = { x: 0, y: 0 }; // tilt the cursor asks for (radians)
      let spin = 0; // extra turn from dragging, eases back to 0
      let spinVel = 0;
      let dragging = false;
      let lastX = 0;
      let lastMove = performance.now();

      const onWindowMove = (e: PointerEvent) => {
        if (!finePointer || reduced || dragging) return;
        target.y = ((e.clientX / window.innerWidth) * 2 - 1) * 0.55;
        target.x = ((e.clientY / window.innerHeight) * 2 - 1) * 0.22;
        lastMove = performance.now();
      };
      const onDown = (e: PointerEvent) => {
        dragging = true;
        lastX = e.clientX;
        spinVel = 0;
        host.setPointerCapture(e.pointerId);
        host.dataset.dragging = "";
      };
      const onMove = (e: PointerEvent) => {
        if (!dragging) return;
        const dx = e.clientX - lastX;
        lastX = e.clientX;
        spin += dx * 0.012;
        spinVel = dx * 0.012;
        lastMove = performance.now();
      };
      const onUp = (e: PointerEvent) => {
        dragging = false;
        delete host.dataset.dragging;
        if (host.hasPointerCapture(e.pointerId)) host.releasePointerCapture(e.pointerId);
      };
      // Arrow keys turn it too
      const onKey = (e: KeyboardEvent) => {
        if (e.key === "ArrowLeft") spinVel -= 0.12;
        else if (e.key === "ArrowRight") spinVel += 0.12;
        else return;
        e.preventDefault();
        lastMove = performance.now();
      };
      window.addEventListener("pointermove", onWindowMove, { passive: true });
      host.addEventListener("pointerdown", onDown);
      host.addEventListener("pointermove", onMove);
      host.addEventListener("pointerup", onUp);
      host.addEventListener("pointercancel", onUp);
      host.addEventListener("keydown", onKey);

      // ---- loop (paused when off screen or the tab is hidden) ----
      let visible = true;
      const io = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible) start();
      });
      io.observe(host);
      let raf = 0;
      let first = true;
      const t0 = performance.now();
      const tick = (now: number) => {
        raf = 0;
        if (!visible || document.hidden) return;
        const t = (now - t0) / 1000;
        const idle = now - lastMove > 2500;

        if (!dragging) {
          spin += spinVel;
          spinVel *= 0.94; // inertia after a flick
          if (Math.abs(spinVel) < 0.002) {
            // settle to the nearest whole turn so it always ends facing forward
            const home = Math.round(spin / (Math.PI * 2)) * Math.PI * 2;
            spin += (home - spin) * 0.06;
          }
        }
        const sway = reduced ? 0 : idle ? Math.sin(t * 0.6) * 0.32 : 0;
        const ty = target.y * (idle ? 0.3 : 1) + sway + spin;
        const tx = target.x * (idle ? 0.3 : 1);
        pivot.rotation.y += (ty - pivot.rotation.y) * (dragging ? 0.35 : 0.08);
        pivot.rotation.x += (tx - pivot.rotation.x) * 0.08;
        pivot.position.y = reduced ? 0 : Math.sin(t * 1.1) * size.y * 0.018;

        renderer.render(scene, camera);
        if (first) {
          first = false;
          setLive(true);
        }
        start();
      };
      const start = () => {
        if (!raf) raf = requestAnimationFrame(tick);
      };
      const onVis = () => start();
      document.addEventListener("visibilitychange", onVis);
      start();

      cleanup = () => {
        cancelAnimationFrame(raf);
        io.disconnect();
        ro.disconnect();
        document.removeEventListener("visibilitychange", onVis);
        window.removeEventListener("pointermove", onWindowMove);
        host.removeEventListener("pointerdown", onDown);
        host.removeEventListener("pointermove", onMove);
        host.removeEventListener("pointerup", onUp);
        host.removeEventListener("pointercancel", onUp);
        host.removeEventListener("keydown", onKey);
        model.traverse((o) => {
          const mesh = o as Mesh;
          if (mesh.isMesh) {
            mesh.geometry.dispose();
            (mesh.material as Material).dispose();
          }
        });
        envTex.dispose();
        pmrem.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    })().catch(() => {
      // Model or WebGL failed: the still image simply stays.
    });

    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  return (
    <div
      ref={mount}
      className={"logo3d " + className}
      data-live={live ? "" : undefined}
      role="img"
      aria-label="House of Sahelii logo in rose gold. Drag, swipe or use the arrow keys to turn it."
      tabIndex={live ? 0 : -1}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="logo3d-poster" src="/brand/logo-3d-poster.webp" alt="" width={520} height={757} fetchPriority="high" />
    </div>
  );
}
