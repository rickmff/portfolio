import { Arrow } from "@/components/Arrow";
import type { Metadata } from "next";
import Image from "next/image";
import { JsonLd } from "@/components/JsonLd";
import { Prose } from "@/components/Prose";
import Link from "@/components/LocaleLink";
import { notFound } from "next/navigation";
import { getPost, getSettings } from "@/lib/data";
import { getDict, getLocale } from "@/lib/i18n/server";
import { bookThumbs } from "@/lib/book-thumbs";
import { imageDims } from "@/lib/image-dims";
import { readingMinutes, renderMarkdown } from "@/lib/markdown";
import { absoluteUrl, breadcrumbs, localeUrl, metaFor, PERSON_ID, profiles, SITE_URL, WEBSITE_ID } from "@/lib/seo";

const tagList = (tags: string) =>
  tags
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await getPost((await params).slug);
  if (!post) return {};
  return metaFor({
    title: post.title,
    description: post.excerpt,
    path: `/blog/${post.slug}`,
    image: post.bannerUrl,
    type: "article",
    publishedTime: post.publishedAt,
    modifiedTime: post.updatedAt,
    tags: tagList(post.tags),
  });
}

export default async function PostPage({ params }: Props) {
  const post = await getPost((await params).slug);
  if (!post) notFound();
  const [t, settings, locale] = await Promise.all([getDict(), getSettings(), getLocale()]);
  const url = localeUrl(locale, `/blog/${post.slug}`);
  const minutes = readingMinutes(post.body);
  const date = new Intl.DateTimeFormat(t.intl, { day: "numeric", month: "long", year: "numeric" });
  return (
    <article className="section">
      <JsonLd
        graph={[
          {
            "@type": "BlogPosting",
            "@id": `${url}#article`,
            url,
            mainEntityOfPage: url,
            headline: post.title,
            description: post.excerpt,
            ...(post.bannerUrl && { image: absoluteUrl(post.bannerUrl) }),
            datePublished: post.publishedAt?.toISOString(),
            dateModified: post.updatedAt.toISOString(),
            inLanguage: locale === "pt" ? "pt-BR" : "en",
            keywords: tagList(post.tags),
            ...(post.topic && { articleSection: post.topic }),
            wordCount: post.body.split(/\s+/).filter(Boolean).length,
            timeRequired: `PT${minutes}M`,
            author: { "@type": "Person", "@id": PERSON_ID, name: settings.name, url: SITE_URL },
            publisher: { "@id": PERSON_ID },
            isPartOf: [{ "@id": localeUrl(locale, "/blog") }, { "@id": WEBSITE_ID }],
          },
          breadcrumbs(locale, [
            { name: settings.name, path: "/" },
            { name: t.blog.eyebrow, path: "/blog" },
            { name: post.title, path: `/blog/${post.slug}` },
          ]),
        ]}
      />
      <header className="wrap page-title reveal">
        <p className="eyebrow post-eyebrow" style={{ margin: 0 }}>
          {post.topic ? <span className="topic-tag">{post.topic}</span> : null}
          {date.format(post.publishedAt!)} · {t.blog.minRead(minutes)}
        </p>
        <h1>{post.title}</h1>
      </header>
      {post.bannerUrl ? (
        <div className="wrap post-banner reveal">
          <div className="post-banner-frame">
            <Image src={post.bannerUrl} alt="" fill sizes="(max-width: 1080px) 100vw, 1000px" priority />
          </div>
        </div>
      ) : null}
      <div className="wrap">
        <Prose html={renderMarkdown(post.body, ...(await Promise.all([imageDims(post.body), bookThumbs(post.body)])))} />
        <aside className="prose post-author">
          <p className="post-author-line">
            <Link href="/about" rel="author">{settings.name}</Link>
            <span className="post-author-links">
              {profiles(settings).map((u) => (
                <a key={u} href={u} rel="me noopener noreferrer" target="_blank" className="link-muted">
                  {new URL(u).hostname.replace(/^www\./, "")}
                </a>
              ))}
            </span>
          </p>
        </aside>
        <p className="prose" style={{ marginTop: 48, fontSize: 13 }}>
          <Link href="/blog" className="link-muted with-arrow"><Arrow dir="left" /> {t.blog.all}</Link>
        </p>
      </div>
    </article>
  );
}
