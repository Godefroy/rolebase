import { getEntry } from 'astro:content'
import config from '../../website.config'

const { langs, defaultLang } = config
export type Lang = (typeof langs)[number]

export async function getTranslations(lang: Lang) {
  const entry = await getEntry('translations', lang)
  return entry!.data as Record<string, any>
}

export function getLangFromUrl(url: URL): Lang {
  const first = url.pathname.split('/')[1]?.replace(/\.html$/, '')
  return langs.includes(first as Lang) ? (first as Lang) : defaultLang
}

export function getLangHref(path: string, currentLang: Lang, targetLang: Lang): string {
  return path.replace(`/${currentLang}`, `/${targetLang}`)
}

/** Extract the slug (folder name) from a content collection entry ID like "my-slug/en" */
export function getSlugFromId(id: string): string {
  return id.split('/')[0]
}

/**
 * Extract the slug of a nested content collection entry, keeping the folder
 * path: "a/b/en" → "a/b", and "a/index/en" → "a" (empty for a root index).
 */
export function getNestedSlugFromId(id: string): string {
  return id.replace(/\/[^/]+$/, '').replace(/^index$|\/index$/, '')
}

/** Get the lang suffix from a content collection entry ID like "my-slug/en" */
export function getLangFromId(id: string): Lang {
  return id.split('/').at(-1) as Lang
}

export function langPath(lang: Lang, path: string): string {
  return `/${lang}${path}`
}

/** Language of the blog shown to a reader of `lang` (the blog has fewer languages). */
export function blogLang(lang: Lang): Lang {
  return hasBlog(lang) ? lang : defaultLang
}

/** Whether the blog has posts in `lang`. */
export function hasBlog(lang: Lang): boolean {
  return (config.blogLangs as readonly Lang[]).includes(lang)
}

/**
 * Languages a page exists in, from its path. Blog posts exist in fewer
 * languages. With `indexed`, the blog index also counts only the languages
 * that have posts: the others show an empty, unindexed page.
 */
export function getPageLangs(path: string, { indexed = false } = {}): readonly Lang[] {
  const [, , section, slug] = path.replace(/\.html$/, '').replace(/\/$/, '').split('/')
  if (section !== 'blog' || (!slug && !indexed)) return langs
  return config.blogLangs
}
