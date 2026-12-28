import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { PageTransition } from "@/components/PageTransition";
import { ScrollReveal } from "@/components/ScrollReveal";
import { getSettings, hasHarness } from "@/lib/data";
import { LocaleProvider } from "@/lib/i18n/client";
import { DICTS } from "@/lib/i18n/dict";
import { getLocale } from "@/lib/i18n/server";
import { pageMeta, personSchema, websiteSchema } from "@/lib/seo";
import { NatalGarland, NatalSkier, NatalSnowfall } from "@/seasonal/natal"; // seasonal:natal
import { AnoNovoConfetti, AnoNovoFireworks, AnoNovoIntro } from "@/seasonal/ano-novo"; // seasonal:ano-novo

export const dynamic = "force-dynamic";

/** Site-wide defaults; each page replaces them with its own canonical and card via `pageMeta`. */
export async function generateMetadata(): Promise<Metadata> {
  const [settings, locale] = await Promise.all([getSettings(), getLocale()]);
  return {
    ...pageMeta(settings, locale, {}),
    title: { default: settings.name, template: `%s — ${settings.name}` },
    authors: [{ name: settings.name, url: "/about" }],
    creator: settings.name,
    verification: {
      ...(settings.googleVerification && { google: settings.googleVerification }),
      ...(settings.bingVerification && { other: { "msvalidate.01": settings.bingVerification } }),
    },
  };
}

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [settings, harness, locale] = await Promise.all([getSettings(), hasHarness(), getLocale()]);
  const t = DICTS[locale];
  const beacon = process.env.CLOUDFLARE_BEACON_TOKEN?.trim();
  return (
    <LocaleProvider locale={locale}>
      <JsonLd graph={[personSchema(settings), websiteSchema(settings, locale)]} />
      <ScrollReveal />
      <PageTransition />
      <SiteHeader settings={settings} harness={harness} t={t} />
      <main>{children}</main>
      {beacon ? (
        <script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon={JSON.stringify({ token: beacon })} />
      ) : null}
      <SiteFooter settings={settings} harness={harness} t={t} />
      <NatalGarland /> {/* seasonal:natal */}
      <NatalSnowfall /> {/* seasonal:natal */}
      <NatalSkier /> {/* seasonal:natal */}
      <AnoNovoFireworks /> {/* seasonal:ano-novo */}
      <AnoNovoConfetti /> {/* seasonal:ano-novo */}
      <AnoNovoIntro /> {/* seasonal:ano-novo */}
    </LocaleProvider>
  );
}
