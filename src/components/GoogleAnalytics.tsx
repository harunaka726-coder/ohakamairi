import Script from "next/script";

export const GA_ID = process.env.NEXT_PUBLIC_GA_ID || "G-8M3EERR1BP";

/** GA4 (same property as harunakajima.com). Production builds only. */
export function GoogleAnalytics() {
  if (process.env.NODE_ENV !== "production" || !GA_ID) return null;
  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
        strategy="afterInteractive"
      />
      <Script id="ga4-init" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${GA_ID}',{page_location:location.origin+location.pathname});`}
      </Script>
    </>
  );
}
