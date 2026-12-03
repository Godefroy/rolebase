import type { PluginOption } from 'vite'

// Runs in the browser, inlined in each HTML entry. Self-contained: no outer
// references, since it is injected through `toString()`.
//
// After a deploy, a page opened earlier (or restored from cache) still asks for
// the old hashed chunks. They are gone, and the SPA fallback answers them with
// index.html, which fails to load as a script. Reload once to get the current
// version.
function reloadOnStaleAssets() {
  const key = 'rolebase-stale-reload'

  function reloadOnce() {
    const last = Number(sessionStorage.getItem(key) || 0)
    // Assets really broken: don't loop.
    if (Date.now() - last < 10000) return false
    sessionStorage.setItem(key, String(Date.now()))
    location.reload()
    return true
  }

  // Entry script and modulepreload links of the HTML.
  window.addEventListener(
    'error',
    (event) => {
      const target = event.target
      if (
        (target instanceof HTMLScriptElement &&
          target.src.includes('/assets/')) ||
        (target instanceof HTMLLinkElement && target.href.includes('/assets/'))
      ) {
        reloadOnce()
      }
    },
    true
  )

  // Lazy-loaded chunks.
  window.addEventListener('vite:preloadError', (event) => {
    if (reloadOnce()) event.preventDefault()
  })
}

// Inlined rather than a built file: a hashed file would be missing too.
export default function staleAssetsReload(): PluginOption {
  return {
    name: 'rolebase-stale-assets-reload',
    apply: 'build',
    transformIndexHtml() {
      return [
        {
          tag: 'script',
          children: `(${reloadOnStaleAssets.toString()})()`,
          injectTo: 'head-prepend',
        },
      ]
    },
  }
}
