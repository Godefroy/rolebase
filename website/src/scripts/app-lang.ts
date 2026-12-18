// Links to the webapp (sign up, log in) carry the page's language, which the
// webapp reads from `?lng=` before the browser's language, then remembers.
const lang = document.documentElement.lang
if (lang) {
  document
    .querySelectorAll<HTMLAnchorElement>('a[href^="/signup"], a[href^="/login"]')
    .forEach((link) => {
      const url = new URL(link.href)
      url.searchParams.set('lng', lang)
      link.href = url.pathname + url.search + url.hash
    })
}
