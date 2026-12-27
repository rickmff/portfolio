"use client";

import Image from "next/image";
import Link from "@/components/LocaleLink";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { localePath } from "@/lib/i18n/dict";
import { useLocale } from "@/lib/i18n/client";
import type { PeekVideo } from "@/lib/blog-peek";
import type { BookThumbs } from "@/lib/markdown";

type Props = {
  href: string;
  title: string;
  topic?: string;
  month: string;
  banner: string | null;
  video?: PeekVideo | null;
  meta: string;
  excerpt: string;
  books?: BookThumbs[string][];
};

/**
 * A post on the writing list. On hover (pointer devices only) a small card trails the cursor
 * with the banner (or a looping clip of the post's demo), reading time, date and excerpt.
 * Hovering a book cover hides that card, grows the cover and names the book; a click opens its shelf page.
 * On touch, the first tap names the book and a second tap on the same cover opens it.
 */
export function PostLink({ href, title, topic, month, banner, video, meta, excerpt, books = [] }: Props) {
  const card = useRef<HTMLSpanElement>(null);
  const clip = useRef<HTMLVideoElement>(null);
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const [onBook, setOnBook] = useState(false);
  const router = useRouter();
  const locale = useLocale();
  const pos = useRef({ x: 0, y: 0, tx: 0, ty: 0, raf: 0 });

  useEffect(() => {
    setMounted(true);
    const p = pos.current;
    return () => cancelAnimationFrame(p.raf);
  }, []);

  // A picked cover lets go on any click elsewhere or on Escape.
  useEffect(() => {
    if (picked === null) return;
    const close = () => setPicked(null);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("click", close);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", close);
      document.removeEventListener("keydown", onKey);
    };
  }, [picked]);

  // The clip only plays while its card is showing, and starts over on every hover.
  useEffect(() => {
    const v = clip.current;
    if (!v) return;
    if (open) {
      v.currentTime = 0;
      v.play().catch(() => {});
    } else v.pause();
  }, [open]);

  const openBook = (slug: string) => router.push(localePath(locale, `/books/${slug}`));

  const follow = () => {
    const p = pos.current;
    p.x += (p.tx - p.x) * 0.1;
    p.y += (p.ty - p.y) * 0.1;
    if (card.current) card.current.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`;
    p.raf = Math.abs(p.tx - p.x) + Math.abs(p.ty - p.y) > 0.3 ? requestAnimationFrame(follow) : 0;
  };

  const place = (e: React.MouseEvent, snap = false) => {
    const p = pos.current;
    const w = card.current?.offsetWidth ?? 260;
    const h = card.current?.offsetHeight ?? 220;
    // Sit to the lower right of the cursor, flipping near the window edges.
    p.tx = e.clientX + 24 + w > window.innerWidth ? e.clientX - w - 24 : e.clientX + 24;
    p.ty = e.clientY + 24 + h > window.innerHeight ? e.clientY - h - 16 : e.clientY + 20;
    if (snap) {
      p.x = p.tx;
      p.y = p.ty;
    }
    if (!p.raf) p.raf = requestAnimationFrame(follow);
  };

  // Portalled to <body>: page wrappers animate transforms, which would trap a fixed element.
  const peek = (
      <span ref={card} className={`post-peek${open && !onBook ? " is-open" : ""}`} aria-hidden="true">
      <span className="post-peek-inner">
        {video ? (
          <span className="post-peek-banner post-peek-clip" style={{ aspectRatio: String(video.ratio) }}>
            <video ref={clip} src={video.src} muted loop playsInline preload="none" />
          </span>
        ) : banner ? (
          <span className="post-peek-banner">
            <Image src={banner} alt="" fill sizes="260px" quality={70} />
          </span>
        ) : null}
        <span className="post-peek-body">
          <span className="post-peek-meta">{meta}</span>
          {excerpt ? <span className="post-peek-excerpt">{excerpt}</span> : null}
        </span>
      </span>
    </span>
  );

  return (
    <Link
      href={href}
      className="post-link"
      onMouseEnter={(e) => {
        place(e, true);
        setOpen(true);
      }}
      onMouseMove={(e) => place(e)}
      onMouseLeave={() => {
        setOpen(false);
        setOnBook(false);
      }}
      onPointerLeave={(e) => e.pointerType === "mouse" && setPicked(null)}
    >
      <span className="dash" />
      <span className="post-link-title">
        <span className="post-link-name">
          {title}
          {books.length ? (
            <span className="post-books" aria-hidden="true">
              {books.map((b, i) => (
                <span
                  key={b.slug}
                  className={`book-chip${picked === i ? " is-picked" : ""}`}
                  role="link"
                  tabIndex={-1}
                  onMouseEnter={() => setOnBook(true)}
                  onMouseLeave={() => setOnBook(false)}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (window.matchMedia("(hover: hover)").matches || picked === i) openBook(b.slug);
                    else setPicked(i);
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="book-thumb" src={b.src} srcSet={b.srcSet} alt="" width={20} height={30} loading="lazy" decoding="async" />
                  <span className="book-tip">{b.title}</span>
                </span>
              ))}
            </span>
          ) : null}
        </span>
        {topic ? <span className="topic-tag">{topic}</span> : null}
      </span>
      <span className="mono" style={{ color: "var(--faint)" }}>{month}</span>
      {mounted ? createPortal(peek, document.body) : null}
    </Link>
  );
}
