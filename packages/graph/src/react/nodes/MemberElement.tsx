import React, { memo, useMemo } from 'react'
import {
  AVATAR_GRAPH_WIDTH,
  getResizedImageUrl,
} from '@rolebase/shared/helpers/getResizedImageUrl'
import { getColor } from '../../helpers/colors'
import settings from '../../settings'
import { NodeData } from '../../types'
import { useGraphRenderContext } from '../GraphRenderContext'
import NodeElement from './NodeElement'
import { nodeSize } from '../styles'

interface Props {
  node: NodeData
  // Zoom scale at the last culling pass (changes between culls, not per frame)
  cullScale: number
  levelHidden?: boolean
  // Inside a circle that displays its centered title, but still shown
  // (Members view, export): no name, it would cover the title
  nameHidden?: boolean
  // Rendered inside an EnterGroup wrapper (see NodeElement)
  inEnterGroup?: boolean
  // Temporarily hidden during a select-relayout animation (see NodeElement)
  hidden?: boolean
}

const { minDiameter, sizeRatio, minFontSize, maxFontSize } =
  settings.memberName

// Memoized: a culling pass only re-renders changed elements
export default memo(function MemberElement({
  node,
  cullScale,
  levelHidden,
  nameHidden,
  inEnterGroup,
  hidden,
}: Props) {
  const { events, colorMode } = useGraphRenderContext()

  // Click
  const { onMemberClick, onMemberContextMenu } = events
  const handleClick = onMemberClick
    ? () =>
        node.data.parentId &&
        node.data.entityId &&
        onMemberClick?.(node.data.parentId, node.data.entityId)
    : undefined

  const handleContextMenu = onMemberContextMenu
    ? (event: React.MouseEvent) => {
        if (!node.data.parentId || !node.data.entityId) return
        event.preventDefault()
        onMemberContextMenu(node.data.parentId, node.data.entityId, {
          x: event.clientX,
          y: event.clientY,
        })
      }
    : undefined

  // Name
  const firstname = useMemo(
    () => node.data.name.replace(/ .*$/, ''),
    [node.data.name]
  )

  // The name keeps a readable size on screen whatever the zoom: its font size
  // is set in on-screen pixels, then converted to node units (the node is
  // scaled by its radius and by the zoom). It is hidden when the avatar gets
  // too small to carry it.
  const screenDiameter = node.r * 2 * cullScale
  const showName = !nameHidden && screenDiameter >= minDiameter
  const screenFontSize = Math.min(
    maxFontSize,
    Math.max(minFontSize, screenDiameter * sizeRatio)
  )
  const fontSize = (screenFontSize * nodeSize) / screenDiameter

  const hue = node.data.colorHue
  const style = {
    '--member-name-bg': getColor(colorMode, 99, 13, 1, hue),
    '--member-name-color': getColor(colorMode, 18, 94, 1, hue),
    '--member-silhouette-color': getColor(colorMode, 60, 40, 1, hue),
  } as React.CSSProperties

  return (
    <NodeElement
      node={node}
      levelHidden={levelHidden}
      inEnterGroup={inEnterGroup}
      hidden={hidden}
      className="member"
      style={style}
      onClick={handleClick}
      onContextMenu={handleContextMenu}
    >
      {node.data.picture ? (
        !inEnterGroup && (
          // <img> (not a background-image) so the platform decodes it
          // asynchronously and can evict it when off-screen, bounding image
          // memory on mobile. Resized: full-resolution photos decode to
          // hundreds of MB.
          // Skipped during the enter animation: an <img> scaled by the group
          // wrapper would be promoted to its own layer instead of painting
          // into the group. It appears when the node hands off to flat
          // rendering.
          <img
            className="member-image"
            src={getResizedImageUrl(node.data.picture, AVATAR_GRAPH_WIDTH)}
            alt=""
            decoding="async"
            draggable={false}
          />
        )
      ) : (
        // Generic silhouette for a member without a picture
        <svg className="member-silhouette" viewBox="0 0 100 100" aria-hidden>
          <path d="M50 22C58.8 22 65 29 65 38C65 44.5 62 49.6 57.6 52.4C71.5 55.5 82.5 66 85 100H15C17.5 66 28.5 55.5 42.4 52.4C38 49.6 35 44.5 35 38C35 29 41.2 22 50 22Z" />
        </svg>
      )}
      {showName && (
        <span className="member-name" style={{ fontSize: `${fontSize}px` }}>
          {firstname}
        </span>
      )}
    </NodeElement>
  )
})
