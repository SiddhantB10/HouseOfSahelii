import type { Metadata, Viewport } from "next";
import Link from "next/link";
import Script from "next/script";
import BagProvider from "@/components/BagProvider";
import Motion from "@/components/Motion";
import Nav from "@/components/Nav";
import WishlistProvider from "@/components/WishlistProvider";
import { site } from "@/lib/config";
import { seller } from "@/lib/env";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "House of Sahelii | Gifts and home", template: "%s | House of Sahelii" },
  description:
    "Keychains, jewellery, festive decor, crockery, lights and so much more. Gifts and home, for your people.",
};

export const viewport: Viewport = { themeColor: "#4A1230" };

const gaId = process.env.NEXT_PUBLIC_GA_ID;
const clarityId = process.env.NEXT_PUBLIC_CLARITY_ID;

function Footer() {
  const s = seller();
  return (
    <footer className="footer glass">
      <div>
        <b>House of Sahelii</b>
        <span>{site.tagline}</span>
      </div>
      <div>
        <b>Help</b>
        <Link href="/track">Track your order</Link>
        <Link href="/contact">Contact us</Link>
        <Link href="/policies/shipping">Shipping</Link>
        <Link href="/policies/returns">Returns and refunds</Link>
      </div>
      <div>
        <b>Legal</b>
        <Link href="/policies/privacy">Privacy policy</Link>
        <Link href="/policies/terms">Terms of service</Link>
        <Link href="/policies/grievance">Grievance officer</Link>
      </div>
      {/* Shown once the real SELLER_* details are set; never the [placeholder] text */}
      {s.name.startsWith("[") || s.address.startsWith("[") ? null : (
        <div>
          <b>Seller details</b>
          <span>
            {s.name}, {s.address}. {s.email}, {s.phone}. GSTIN {s.gstin}
          </span>
        </div>
      )}
    </footer>
  );
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Jost:wght@300;400;500&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <BagProvider>
          <WishlistProvider>
          <div className="burn" data-state="idle">
            <div className="burn-under" data-burn-under inert>
              <h2 tabIndex={-1}>Goodbye for now</h2>
              <p>Your account has been deleted.</p>
              <a href="/">Back to the shop</a>
            </div>

            <div className="app" data-burn-paper>
              <div className="bg" aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
                <b className="grain" />
              </div>
              <Nav />
              <div className="scroll" id="scroll">
                {children}
                <Footer />
              </div>
            </div>

            <Motion />
            <canvas className="burn-glow" data-burn-glow aria-hidden="true" />
            <canvas data-burn-embers aria-hidden="true" />
          </div>
          </WishlistProvider>
        </BagProvider>

        {gaId ? (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="afterInteractive" />
            <Script id="ga" strategy="afterInteractive">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${gaId}');`}
            </Script>
          </>
        ) : null}
        {clarityId ? (
          <Script id="clarity" strategy="afterInteractive">
            {`(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","${clarityId}");`}
          </Script>
        ) : null}
      </body>
    </html>
  );
}
