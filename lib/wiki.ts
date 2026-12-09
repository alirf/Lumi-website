import { promises as fs } from "fs";
import path from "path";
import matter from "gray-matter";
import { localeFallbacks, type Locale } from "@/i18n/locale";

export type WikiMeta = {
  slug: string;
  title: string;
  description: string;
  route?: string;
  icon?: string;
  group?: string;
  order?: number;
};

export type WikiPage = WikiMeta & {
  body: string;
  isFallback: boolean;
};

const WIKI_DIR = path.join(process.cwd(), "docs/wiki");

// Production cache: locale:slug → WikiPage | null
const cache = new Map<string, WikiPage | null>();

async function readFile(slug: string, locale: Locale): Promise<string | null> {
  const filePath = path.join(WIKI_DIR, locale, "admin", `${slug}.md`);
  try {
    return await fs.readFile(filePath, "utf-8");
  } catch {
    return null;
  }
}

async function loadPage(slug: string, locale: Locale): Promise<WikiPage | null> {
  const cacheKey = `${locale}:${slug}`;
  if (process.env.NODE_ENV !== "development" && cache.has(cacheKey)) {
    return cache.get(cacheKey) ?? null;
  }

  let source: string | null = null;
  let isFallback = false;
  const fallbackOrder = localeFallbacks(locale);

  for (const candidate of fallbackOrder) {
    source = await readFile(slug, candidate);
    if (source !== null) {
      isFallback = candidate !== locale;
      break;
    }
  }

  if (source === null) {
    if (process.env.NODE_ENV !== "development") cache.set(cacheKey, null);
    return null;
  }

  const { data, content } = matter(source);
  const page: WikiPage = {
    slug,
    title: data.title ?? slug,
    description: data.description ?? "",
    route: data.route,
    icon: data.icon,
    group: data.group,
    order: data.order,
    body: content,
    isFallback,
  };

  if (process.env.NODE_ENV !== "development") cache.set(cacheKey, page);
  return page;
}

export async function listWikiPages(locale: Locale): Promise<WikiMeta[]> {
  // Union the slugs from every fallback locale. Otherwise a locale without its
  // own docs directory (e.g. fa before the Wiki has been translated) appears empty.
  const slugSet = new Set<string>();
  await Promise.all(
    localeFallbacks(locale).map(async (candidate) => {
      const dir = path.join(WIKI_DIR, candidate, "admin");
      try {
        const files = await fs.readdir(dir);
        for (const file of files) {
          if (file.endsWith(".md") && !file.startsWith("_")) {
            slugSet.add(file.replace(/\.md$/, ""));
          }
        }
      } catch {
        // A missing locale directory simply contributes no slugs.
      }
    }),
  );

  const slugs = [...slugSet];
  const pages = await Promise.all(slugs.map((s) => loadPage(s, locale)));
  return (pages.filter(Boolean) as WikiPage[]).sort(
    (a, b) => (a.order ?? 99) - (b.order ?? 99)
  );
}

export async function getWikiPage(slug: string, locale: Locale): Promise<WikiPage | null> {
  return loadPage(slug, locale);
}

export async function getWikiIndex(locale: Locale): Promise<WikiPage | null> {
  return loadPage("_index", locale);
}
