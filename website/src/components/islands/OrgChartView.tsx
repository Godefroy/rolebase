import GraphShortcutsModalButton from '@/graph/components/GraphShortcutsModalButton'
import { CirclesGraphView, GraphProvider, isMac } from '@rolebase/graph'
import { CirclesGraphViews, type GraphEvents } from '@rolebase/graph'
import type { OrgData } from '@rolebase/shared/model/OrgData'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  getDemoOrgData,
  type DemoOrgKey,
  type DemoTexts,
} from '@rolebase/graph/demo'
import { getClientCaseOrgData } from '../../demo/clientCaseOrgData'
import { currentLang, track } from '../../utils/analytics'
import WebappProviders from './WebappProviders'

interface Props {
  // Which example organization to render ('demo' | 'simple'), as a string
  // since it comes from the Astro wrapper props.
  demo?: string
  // Real org chart of a client case (its slug), instead of an example
  clientCase?: string
  // Translated role texts (the `demo` i18n subtree), passed from the wrapper
  texts: DemoTexts
  // Graph framing ('Circles' | 'Tree' | 'Members'), as a string from the wrapper
  view?: string
  // Fold the view around the selected role
  folded?: boolean
  // Overlay the shortcuts button, like the org chart options in the app
  shortcuts?: boolean
  // Language of the shortcuts button and modal
  lang?: string
  // Force members and deep circles visible at any zoom (static illustration)
  showAllNodes?: boolean
  // Zoom in on this circle on load (cleaner than showAllNodes for nested views)
  focus?: string
  colorMode?: 'light' | 'dark'
}

// Read-only, illustrative org chart used in documentation pages. Renders a
// static example organization with pan/zoom and circle selection only (no
// editing). Built on the same D3 graph as the product (`@rolebase/graph`).
// Always framed on the whole chart: an illustration has to show what it
// illustrates, where the product opens a tree on its first card.
export default function OrgChartView({
  demo = 'demo',
  clientCase,
  texts,
  view = CirclesGraphViews.Circles,
  folded = false,
  shortcuts = false,
  lang = 'en',
  showAllNodes = true,
  focus,
  colorMode = 'light',
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const graphRef = useRef<{ selectCircle(id: string): void } | undefined>()
  const [size, setSize] = useState<{ width: number; height: number } | null>(
    null
  )
  const [selectedCircleId, setSelectedCircleId] = useState<string | undefined>(
    focus
  )

  const org: OrgData = useMemo(
    () =>
      clientCase
        ? getClientCaseOrgData(clientCase)
        : getDemoOrgData(demo as DemoOrgKey, texts),
    [demo, clientCase, texts]
  )

  // Zoom in on the focused circle once the graph has settled (its initial
  // zoom-to-fit would otherwise override an up-front selection).
  useEffect(() => {
    if (!focus || !size) return
    const timeout = setTimeout(() => graphRef.current?.selectCircle(focus), 600)
    return () => clearTimeout(timeout)
  }, [focus, size])

  // Track the container size so the graph fills its wrapper.
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect
      if (rect) setSize({ width: rect.width, height: rect.height })
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // Strongest product-interest signal the marketing site can emit: the visitor
  // played with the org chart instead of scrolling past it. Sent once.
  const usageTracked = useRef(false)
  const trackUsage = () => {
    if (usageTracked.current) return
    usageTracked.current = true
    track('site_orgchart_demo_used', {
      demo: clientCase ?? demo,
      page: location.pathname,
      lang: currentLang(),
    })
  }

  const events: GraphEvents = useMemo(
    () => ({
      onCircleClick: (circleId) => {
        trackUsage()
        setSelectedCircleId(circleId)
      },
      onMemberClick: (circleId) => {
        trackUsage()
        setSelectedCircleId(circleId)
      },
      onClickOutside: () => setSelectedCircleId(undefined),
    }),
    []
  )

  return (
    // The shortcuts modal reads the graph from this context to list only the
    // interactions this chart answers to
    <GraphProvider>
      <div
        ref={containerRef}
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          textAlign: 'left',
          borderRadius: '0.75rem',
          border: '1px solid rgba(124, 58, 237, 0.18)',
          overflow: 'hidden',
          background: '#fafafa',
        }}
      >
        {size && (
          <CirclesGraphView
            ref={graphRef as never}
            key={colorMode}
            view={view as CirclesGraphViews}
            folded={folded}
            org={org}
            width={size.width}
            height={size.height}
            colorMode={colorMode}
            events={events}
            selectedCircleId={selectedCircleId}
            showAllNodes={showAllNodes}
            scrollable
            scrollZoomHint={texts.ui?.scrollZoom.replace(
              '{key}',
              isMac ? '⌘' : 'Ctrl'
            )}
          />
        )}

        {shortcuts && (
          <WebappProviders lang={lang}>
            {/* Clicking a role only zooms here: there is no panel to open, and
                nothing is editable */}
            <GraphShortcutsModalButton
              only={['zoom', 'pan']}
              position="absolute"
              top={3}
              right={3}
              zIndex={1}
            />
          </WebappProviders>
        )}
      </div>
    </GraphProvider>
  )
}
