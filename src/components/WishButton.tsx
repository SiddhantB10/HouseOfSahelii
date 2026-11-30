"use client";
import { useWishlist } from "./WishlistProvider";

export function Heart({ filled, size = 20 }: { filled: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
      <path d="M12 20.5c-5.5-3.8-9-7.2-9-11A4.6 4.6 0 0 1 7.6 5c1.8 0 3.3.9 4.4 2.4C13.1 5.9 14.6 5 16.4 5A4.6 4.6 0 0 1 21 9.5c0 3.8-3.5 7.2-9 11z" />
    </svg>
  );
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
        toggle(slug);
      }}
    >
      <Heart filled={on} />
    </button>
  );
}
