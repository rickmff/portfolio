import "server-only";
import { getImageProps } from "next/image";
import { getBooks } from "./data";
import { BLOB_HOST, BOOK_HREF, type BookThumbs } from "./markdown";

const THUMB_W = 20;

/** The shelf slugs a Markdown body links to, in reading order, each once. */
export function bookSlugs(markdown: string) {
  const found = [...markdown.matchAll(/\]\(\s*<?([^\s)>]+)/g)].map((m) => m[1].match(BOOK_HREF)?.[1]);
  return [...new Set(found.filter((s): s is string => !!s))];
}

/**
 * The covers of the books one or more Markdown bodies link to, so each link can show a small thumbnail.
 * Local and Blob covers go through Next's optimiser at thumbnail size; other hosts are used as-is.
 * Books without a cover are left out and their links stay plain.
 */
export async function bookThumbs(...markdown: string[]): Promise<BookThumbs> {
  const slugs = new Set(markdown.flatMap(bookSlugs));
  if (!slugs.size) return {};
  const out: BookThumbs = {};
  for (const b of await getBooks()) {
    if (!slugs.has(b.slug) || !b.coverUrl) continue;
    if (!b.coverUrl.startsWith("/") && !BLOB_HOST.test(b.coverUrl)) {
      out[b.slug] = { slug: b.slug, src: b.coverUrl, title: b.title };
      continue;
    }
    const { props } = getImageProps({ src: b.coverUrl, alt: "", width: THUMB_W, height: THUMB_W * 1.5 });
    out[b.slug] = { slug: b.slug, src: props.src, srcSet: props.srcSet, title: b.title };
  }
  return out;
}
