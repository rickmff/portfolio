import type { BookStatus } from "@/db/schema";

export const LOCALES = ["en", "pt"] as const;
export type Locale = (typeof LOCALES)[number];
export const LOCALE_COOKIE = "lang";
/** Request header the middleware sets from the URL: `/pt/...` is Portuguese, everything else English. */
export const LOCALE_HEADER = "x-locale";
export const DEFAULT_LOCALE: Locale = "en";

/** The URL of `path` in `locale`: English stays unprefixed, Portuguese lives under `/pt`. */
export function localePath(locale: Locale, path: string) {
  if (locale === DEFAULT_LOCALE || !path.startsWith("/") || path.startsWith("//")) return path;
  return path === "/" ? "/pt" : path.startsWith("/?") || path.startsWith("/#") ? `/pt${path.slice(1)}` : `/pt${path}`;
}

/** Splits a visible pathname into its language and the path the app routes on. */
export function splitLocale(pathname: string): { locale: Locale; path: string } {
  if (pathname === "/pt" || pathname.startsWith("/pt/")) return { locale: "pt", path: pathname.slice(3) || "/" };
  return { locale: DEFAULT_LOCALE, path: pathname };
}

const en = {
  intl: "en",
  nav: { home: "Home", work: "Projects", books: "Books", writing: "Writing", harness: "Harness", about: "About", email: "Email" },
  home: {
    now: "Now",
    latestWork: "Latest Work",
    recentlyRead: "Recently read",
    allBooks: "All books",
    writing: "Writing",
    allWriting: "All writing",
    noProjects: "No projects yet.",
    showMore: "Show more",
    showLess: "Show less",
    desktop: "Desktop",
    mobile: "Mobile",
    play: "Play",
    pause: "Pause",
    github: "On GitHub",
    githubProfile: (login: string) => `@${login} on GitHub`,
    contributionsYear: (n: string) => `${n} contributions in the last year`,
    contributionsDay: (n: number, date: string) => `${n === 0 ? "No" : n} contribution${n === 1 ? "" : "s"} on ${date}`,
  },
  books: {
    eyebrow: "Library",
    title: "Books that changed how I build things.",
    readAndReading: "Read & reading",
    status: { reading: "Reading", read: "Read", next: "Waitlist", wishlist: "Waitlist", abandoned: "Put down" } as Record<BookStatus, string>,
    readingNow: "Reading now",
    readIn: (y: number) => `Read in ${y}`,
    hint: "Pick a book off the shelf · click it again to open · ← → to browse · Esc to put it back",
    openBook: "Open the book",
    openPageFor: (t: string) => `Open the page for ${t}`,
    clickAgain: "Click again to open the book",
    by: (t: string, a: string) => `${t} by ${a}`,
    synopsis: "Synopsis",
    notes: "My notes",
    readFree: "Read it free · public domain",
    readOnline: "Read online",
    keepReading: (p: number) => `Keep reading · p. ${p}`,
    download: "Download",
    preview: "Preview",
    fullPreview: "Read on Google Books",
    closePreview: "Close preview",
    previewOf: (t: string) => `Google Books preview of ${t}`,
    previewNote: "Pages the publisher chose to show, via Google Books.",
    edition: (lang: string, tr?: string) => `${lang === "pt" ? "Portuguese" : "English"} edition${tr ? ` · translated by ${tr}` : ""}`,
    langs: { pt: "Português", en: "English" } as Record<string, string>,
    source: "Public domain text from Project Gutenberg.",
    contents: "Contents",
    page: (p: number, n: number) => `Page ${p} of ${n}`,
    prev: "Previous",
    next: "Next",
    backToBook: "Back to the book",
    readerError: "The text could not be loaded right now. Try again in a moment, or read it at the source.",
    more: "More books",
    coverOf: (t: string) => `Cover of ${t}`,
    model: (t: string) => `3D model of ${t}. Drag or use the arrow keys to turn it.`,
    dragHint: "Drag to turn the book",
    spoilers: "Spoilers · hidden",
    reveal: "Reveal notes",
    hide: "Hide again",
  },
  quotes: {
    eyebrow: "Quotes",
    title: "One line from every book I read, the one that stayed.",
    link: "All quotes",
    findInBook: "Find it in the book",
    empty: "No quotes yet.",
  },
  blog: {
    eyebrow: "Writing",
    title: "Notes on building software with AI, agents, products and self‑hosting.",
    minRead: (n: number) => `${n} min read`,
    by: "By",
    writtenBy: "Written by",
    all: "All writing",
    empty: "Nothing published yet.",
  },
  work: {
    visit: "Visit",
    source: "Source",
    more: "More work",
    eyebrow: "All projects",
    title: "Things I have built, from client sites to products of my own.",
  },
  about: {
    eyebrow: "About",
    projects: "Projects",
    avatar: {
      eyebrow: "Ask me",
      lede: "An AI version of me that knows what's on this site. Ask about my work, projects, writing or books.",
      placeholder: "Ask something…",
      send: "Send",
      thinking: "Thinking",
      note: "AI answers can be wrong. For anything important, reach me on LinkedIn.",
      you: "You",
      me: "Me",
      reset: "New conversation",
      suggestions: ["What are you building now?", "How do you use AI in your work?", "Which book would you recommend?"],
    },
  },
  harness: { eyebrow: "Harness", title: "The tools and setup I build with.", empty: "Coming soon." },
  language: "Language",
};

export type Dict = typeof en;

const pt: Dict = {
  intl: "pt-BR",
  nav: { home: "Início", work: "Projetos", books: "Livros", writing: "Textos", harness: "Harness", about: "Sobre", email: "Email" },
  home: {
    now: "Agora",
    latestWork: "Trabalhos recentes",
    recentlyRead: "Lidos recentemente",
    allBooks: "Todos os livros",
    writing: "Textos",
    allWriting: "Todos os textos",
    noProjects: "Nenhum projeto ainda.",
    showMore: "Ver mais",
    showLess: "Ver menos",
    desktop: "Desktop",
    mobile: "Mobile",
    play: "Reproduzir",
    pause: "Pausar",
    github: "No GitHub",
    githubProfile: (login: string) => `@${login} no GitHub`,
    contributionsYear: (n: string) => `${n} contribuições no último ano`,
    contributionsDay: (n: number, date: string) =>
      n === 0 ? `Nenhuma contribuição em ${date}` : `${n} contribuiç${n === 1 ? "ão" : "ões"} em ${date}`,
  },
  books: {
    eyebrow: "Biblioteca",
    title: "Livros que mudaram o jeito como eu construo coisas.",
    readAndReading: "Lidos e lendo",
    status: { reading: "Lendo", read: "Lido", next: "Lista de espera", wishlist: "Lista de espera", abandoned: "Abandonei" },
    readingNow: "Lendo agora",
    readIn: (y: number) => `Lido em ${y}`,
    hint: "Escolha um livro da estante · clique de novo para abrir · ← → para navegar · Esc para guardar",
    openBook: "Abrir o livro",
    openPageFor: (t: string) => `Abrir a página de ${t}`,
    clickAgain: "Clique de novo para abrir o livro",
    by: (t: string, a: string) => `${t}, de ${a}`,
    synopsis: "Sinopse",
    notes: "Minhas notas",
    readFree: "Ler grátis · domínio público",
    readOnline: "Ler online",
    keepReading: (p: number) => `Continuar lendo · p. ${p}`,
    download: "Baixar",
    preview: "Prévia",
    fullPreview: "Ler no Google Books",
    closePreview: "Fechar prévia",
    previewOf: (t: string) => `Prévia de ${t} no Google Books`,
    previewNote: "Páginas que a editora liberou, via Google Books.",
    edition: (lang: string, tr?: string) => `Edição em ${lang === "pt" ? "português" : "inglês"}${tr ? ` · tradução de ${tr}` : ""}`,
    langs: { pt: "Português", en: "English" },
    source: "Texto em domínio público do Project Gutenberg.",
    contents: "Sumário",
    page: (p: number, n: number) => `Página ${p} de ${n}`,
    prev: "Anterior",
    next: "Próxima",
    backToBook: "Voltar ao livro",
    readerError: "Não foi possível carregar o texto agora. Tente de novo em instantes, ou leia na fonte.",
    more: "Mais livros",
    coverOf: (t: string) => `Capa de ${t}`,
    model: (t: string) => `Modelo 3D de ${t}. Arraste ou use as setas para girar.`,
    dragHint: "Arraste para girar o livro",
    spoilers: "Spoilers · escondido",
    reveal: "Revelar notas",
    hide: "Esconder de novo",
  },
  quotes: {
    eyebrow: "Citações",
    title: "Uma frase de cada livro que eu li, a que ficou.",
    link: "Todas as citações",
    findInBook: "Encontrar no livro",
    empty: "Nenhuma citação ainda.",
  },
  blog: {
    eyebrow: "Textos",
    title: "Notas sobre construir software com IA, agentes, produtos e self‑hosting.",
    minRead: (n: number) => `${n} min de leitura`,
    by: "Por",
    writtenBy: "Escrito por",
    all: "Todos os textos",
    empty: "Nada publicado ainda.",
  },
  work: {
    visit: "Visitar",
    source: "Código",
    more: "Mais projetos",
    eyebrow: "Todos os projetos",
    title: "Coisas que construí, de sites para clientes a produtos meus.",
  },
  about: {
    eyebrow: "Sobre",
    projects: "Projetos",
    avatar: {
      eyebrow: "Pergunte",
      lede: "Uma versão de mim feita com IA, que conhece o que está neste site. Pergunte sobre meu trabalho, projetos, textos ou livros.",
      placeholder: "Pergunte alguma coisa…",
      send: "Enviar",
      thinking: "Pensando",
      note: "Respostas de IA podem errar. Para algo importante, fale comigo no LinkedIn.",
      you: "Você",
      me: "Eu",
      reset: "Nova conversa",
      suggestions: ["No que você está trabalhando agora?", "Como você usa IA no trabalho?", "Que livro você recomenda?"],
    },
  },
  harness: { eyebrow: "Harness", title: "As ferramentas e o setup com que eu construo.", empty: "Em breve." },
  language: "Idioma",
};

export const DICTS: Record<Locale, Dict> = { en, pt };

/** English unless the browser's preferred language is Brazilian Portuguese (or plain "pt"). */
export function localeFromAcceptLanguage(header: string | null): Locale {
  const first = header
    ?.split(",")
    .map((part) => {
      const [tag, q] = part.trim().split(";q=");
      return { tag: tag.toLowerCase(), q: q ? Number(q) : 1 };
    })
    .sort((a, b) => b.q - a.q)[0]?.tag;
  return first === "pt-br" || first === "pt" ? "pt" : "en";
}
