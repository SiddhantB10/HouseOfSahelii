"use client";
import { WISH_ADD_EVENT } from "./Motion";
import { useWishlist } from "./WishlistProvider";

const HEART_PATH =
  "M12 20.5c-5.5-3.8-9-7.2-9-11A4.6 4.6 0 0 1 7.6 5c1.8 0 3.3.9 4.4 2.4C13.1 5.9 14.6 5 16.4 5A4.6 4.6 0 0 1 21 9.5c0 3.8-3.5 7.2-9 11z";

export function Heart({ filled, size = 20 }: { filled: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
      <path d={HEART_PATH} />
    </svg>
  );
}

const EASE = "cubic-bezier(.16,1,.3,1)";

/**
 * A filled heart lifts off the button and floats in an arc to the wishlist heart in the nav.
 * The nav heart pops when it lands and the "Saved to your wishlist" note appears.
 * Reduced motion: no flight; the note appears straight away.
 */
function flyToWishlist(from: Element) {
  const announce = () => window.dispatchEvent(new CustomEvent(WISH_ADD_EVENT));
  const target = document.querySelector('nav[aria-label="Main"] > a[href="/wishlist"] svg');
  if (!target || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    announce();
    return;
  }
  const a = from.getBoundingClientRect();
  const b = target.getBoundingClientRect();
  const size = 26;
  const x0 = a.left + a.width / 2 - size / 2;
  const y0 = a.top + a.height / 2 - size / 2;
  const dx = b.left + b.width / 2 - size / 2 - x0;
  const dy = b.top + b.height / 2 - size / 2 - y0;
  // A soft bow: the heart peaks a little above the higher of the two points (more for longer
  // flights), but never above the top of the screen.
  const startY = y0 + size / 2;
  const bow = Math.min(90, Math.max(30, Math.hypot(dx, dy) * 0.12));
  const peakAbs = Math.max(16, Math.min(startY, startY + dy) - bow);
  const peak = peakAbs - startY;

  // Outer layer travels sideways steadily; inner layer rises then settles, so together
  // they trace a soft curve rather than a straight line.
  const outer = document.createElement("div");
  outer.className = "wish-flight";
  outer.style.left = x0 + "px";
  outer.style.top = y0 + "px";
  const inner = document.createElement("div");
  inner.innerHTML = `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="${HEART_PATH}"/></svg>`;
  outer.appendChild(inner);
  document.body.appendChild(outer);

  const duration = 760;
  outer.animate(
    [
      { transform: "translate(0, 0)" },
      { transform: `translate(${dx}px, 0)` },
    ],
    // sideways travel starts promptly and eases into the landing, so the path reads as a diagonal curve
    { duration, easing: "cubic-bezier(.25,.1,.25,1)", fill: "forwards" },
  );
  const flight = inner.animate(
    [
      // rise: slows as it reaches the top of the arc
      { transform: "translateY(0) scale(1) rotate(0deg)", easing: "cubic-bezier(.2,.7,.4,1)" },
      // fall: gathers speed into the nav heart
      { transform: `translateY(${peak}px) scale(1.2) rotate(-10deg)`, offset: 0.42, easing: "cubic-bezier(.55,0,.8,.45)" },
      { transform: `translateY(${dy}px) scale(.7) rotate(0deg)` },
    ],
    { duration, easing: "linear", fill: "forwards" },
  );
  flight.finished
    .then(() => {
      outer.remove();
      announce();
    })
    .catch(() => outer.remove());
}

/** Heart button that saves a product to the wishlist. */
export default function WishButton({ slug, name, className = "wish" }: { slug: string; name: string; className?: string }) {
  const { has, toggle } = useWishlist();
  const on = has(slug);
  return (
    <button
      type="button"
      className={className}
      aria-pressed={on}
      aria-label={on ? `Remove ${name} from your wishlist` : `Save ${name} to your wishlist`}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!on) {
          const icon = e.currentTarget.querySelector("svg");
          if (icon && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            icon.animate(
              [{ transform: "scale(1)" }, { transform: "scale(1.3)", offset: 0.4 }, { transform: "scale(1)" }],
              { duration: 420, easing: EASE },
            );
          }
          flyToWishlist(icon ?? e.currentTarget);
        }
        const card = on && window.location.pathname === "/wishlist" ? e.currentTarget.closest<HTMLElement>(".card") : null;
        if (card && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          const exit = card.animate(
            [
              { opacity: 1, transform: "scale(1)" },
              { opacity: 0, transform: "scale(.96) translateY(6px)" },
            ],
            { duration: 220, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" },
          );
          // Remove once, when the fade ends, or after 260 ms at the latest: a paused or
          // background tab may never report the animation as finished
          let done = false;
          const remove = () => {
            if (done) return;
            done = true;
            toggle(slug);
            // if the card is somehow still on the page, never leave it invisible
            window.setTimeout(() => {
              if (card.isConnected) exit.cancel();
            }, 120);
          };
          exit.finished.then(remove, remove);
          window.setTimeout(remove, 260);
          return;
        }
        toggle(slug);
      }}
    >
      <Heart filled={on} />
    </button>
  );
}
