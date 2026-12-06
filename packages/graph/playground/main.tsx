import React, { useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { OrgData } from '@rolebase/shared/model/OrgData'
import type {
  CircleMemberFragment,
  MemberFragment,
} from '@rolebase/shared/gql'
import { getDemoFragments } from '../src/demo/orgDemoData'
import { CirclesGraphView, CirclesGraphViews, GraphProvider } from '../src'

// Demo org (roles named after their keys), plus the cases the demo leaves out: members without a
// picture, long first names, and a circle crowded with small avatars
function getOrg(): OrgData {
  const demo = getDemoFragments('demo', {
    roles: {},
    views: { circles: '', tree: '', members: '' },
  })
  const [template] = demo.members
  const extraNames = [
    'Jean-Christophe Lefebvre',
    'Maximilien',
    'Anne-Sophie',
    'Bo',
    'Wolfgang',
    'Nathalie',
    'Ibrahim',
    'Guillaume',
  ]
  const extraMembers: MemberFragment[] = extraNames.map((name, i) => ({
    ...template,
    id: `member-extra-${i}`,
    name,
    picture: null,
    userId: null,
    role: null,
  }))
  const members = [...demo.members, ...extraMembers]
  const crowdedCircleId = 'circle-business'
  const extraCircleMembers: CircleMemberFragment[] = members.map(
    (member) => ({
      ...demo.circleMembers[0],
      id: `cm-extra-${member.id}`,
      circleId: crowdedCircleId,
      memberId: member.id,
    })
  )
  return new OrgData({
    ...demo,
    members,
    circleMembers: [
      ...demo.circleMembers.filter((cm) => cm.circleId !== crowdedCircleId),
      ...extraCircleMembers,
    ],
  })
}

function App() {
  const params = new URLSearchParams(location.search)
  const [colorMode, setColorMode] = useState<'light' | 'dark'>(
    (params.get('mode') as 'light' | 'dark') ||
      (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
  )
  const [view, setView] = useState<CirclesGraphViews>(CirclesGraphViews.Circles)
  const [selected, setSelected] = useState<string>()
  const [selectedMember, setSelectedMember] = useState<string>()
  // Stand-in for the app context menu: says what was targeted, and where
  const [menu, setMenu] = useState<{ x: number; y: number; label: string }>()
  const [size, setSize] = useState({ width: innerWidth, height: innerHeight })
  const org = useMemo(getOrg, [])

  useEffect(() => {
    const handleResize = () =>
      setSize({ width: innerWidth, height: innerHeight })
    addEventListener('resize', handleResize)
    return () => removeEventListener('resize', handleResize)
  }, [])

  const events = useMemo(
    () => ({
      onCircleClick: (circleId: string) => {
        setSelected(circleId)
        setSelectedMember(undefined)
      },
      onMemberClick: (circleId: string, memberId: string) => {
        setSelected(circleId)
        setSelectedMember(memberId)
      },
      onClickOutside: () => {
        setSelected(undefined)
        setSelectedMember(undefined)
        setMenu(undefined)
      },
      onCircleContextMenu: (
        circleId: string,
        position: { x: number; y: number }
      ) => setMenu({ ...position, label: `Role ${circleId}` }),
      onMemberContextMenu: (
        circleId: string,
        memberId: string,
        position: { x: number; y: number }
      ) => setMenu({ ...position, label: `Member ${memberId}` }),
    }),
    []
  )
  const dark = colorMode === 'dark'

  // Like the app menu: a press, a scroll or a zoom outside closes it
  useEffect(() => {
    if (!menu) return
    const handleOutside = (event: Event) => {
      if ((event.target as Element).closest?.('.playground-menu')) return
      setMenu(undefined)
    }
    // Deferred: the touch that opened the menu by a long press ends after it
    const timeout = setTimeout(() => {
      addEventListener('pointerdown', handleOutside, true)
      addEventListener('wheel', handleOutside, true)
    })
    return () => {
      clearTimeout(timeout)
      removeEventListener('pointerdown', handleOutside, true)
      removeEventListener('wheel', handleOutside, true)
    }
  }, [menu])

  return (
    <GraphProvider>
      <div
        style={{
          position: 'fixed',
          inset: 0,
          background: dark ? '#1A202C' : '#fff',
          color: dark ? '#fff' : '#1A202C',
        }}
      >
        <CirclesGraphView
          key={colorMode + view}
          view={view}
          org={org}
          width={size.width}
          height={size.height}
          colorMode={colorMode}
          events={events}
          selectedCircleId={selected}
          selectedMemberId={selectedMember}
        />
        {menu && (
          <div
            className="playground-menu"
            onClick={() => setMenu(undefined)}
            style={{
              position: 'fixed',
              left: menu.x,
              top: menu.y,
              zIndex: 40,
              padding: '8px 12px',
              borderRadius: 8,
              background: dark ? '#2D3748' : '#fff',
              boxShadow: '0 4px 16px rgba(0, 0, 0, 0.2)',
              fontSize: 14,
            }}
          >
            {menu.label}
          </div>
        )}
        <div
          style={{
            position: 'absolute',
            top: 8,
            left: 8,
            display: 'flex',
            gap: 6,
            zIndex: 30,
          }}
        >
          <button onClick={() => setColorMode(dark ? 'light' : 'dark')}>
            {dark ? 'Light' : 'Dark'}
          </button>
          {Object.values(CirclesGraphViews).map((v) => (
            <button key={v} onClick={() => setView(v)} disabled={v === view}>
              {v}
            </button>
          ))}
        </div>
      </div>
    </GraphProvider>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
