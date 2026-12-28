import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Analytics } from "@vercel/analytics/next";
import { getLocale } from "@/lib/i18n/server";
import { SITE_URL } from "@/lib/seo";
import "./globals.css";
import { HalloweenGate } from "@/seasonal/halloween"; // seasonal:halloween
import { NatalGate } from "@/seasonal/natal"; // seasonal:natal
import { AnoNovoGate } from "@/seasonal/ano-novo"; // seasonal:ano-novo

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Henrique Faria", template: "%s — Henrique Faria" },
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const locale = await getLocale();
  return (
    <html lang={locale === "pt" ? "pt-BR" : "en"} suppressHydrationWarning /* seasonal:halloween seasonal:natal seasonal:ano-novo */>
      <head>
        {/* seasonal:halloween */}
        <HalloweenGate />
        {/* seasonal:natal */}
        <NatalGate />
        {/* seasonal:ano-novo */}
        <AnoNovoGate />
      </head>
      <body className={`${GeistSans.variable} ${GeistMono.variable}`}>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
