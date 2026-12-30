import { describe, expect, it } from 'vitest'
import { prepareTables } from './prepareTables'
import { addTable, TableName, Tables } from './tables'
import { governanceCells, itemsCells } from './testFixtures'

function prepare(
  changes: Partial<Record<TableName, string[][]>> = {},
  lang = 'en'
) {
  const tables: Tables = {}
  const cells = { ...governanceCells, ...itemsCells, ...changes }
  for (const [name, table] of Object.entries(cells)) {
    if (table) addTable(tables, name as TableName, table)
  }
  const org = prepareTables(tables, 'org', lang)

  const getCircles = (name: string) =>
    org.circles.filter(
      (c) => org.roles.find((r) => r.id === c.roleId)?.name === name
    )
  const getRole = (name: string, parentName?: string) => {
    const parent = parentName && getCircles(parentName)[0]
    const circle = getCircles(name).find(
      (c) => !parent || c.parentId === parent.id
    )
    return org.roles.find((r) => r.id === circle?.roleId)
  }
  const getMember = (name: string) => org.members.find((m) => m.name === name)!
  // Names of the members of a role, in a parent role when it has homonyms
  const getMembers = (name: string, parentName?: string) => {
    const parent = parentName && getCircles(parentName)[0]
    const circle = getCircles(name).find(
      (c) => !parent || c.parentId === parent.id
    )
    return org.circleMembers
      .filter((cm) => cm.circleId === circle?.id)
      .map((cm) => org.members.find((m) => m.id === cm.memberId)?.name)
  }
  return { ...org, getCircles, getRole, getMember, getMembers }
}

describe('prepareTables', () => {
  it('builds the org chart from circles and roles', () => {
    const { circles, roles, getCircles, getRole } = prepare()

    // 3 circles and 6 roles
    expect(circles).toHaveLength(9)
    const [root] = getCircles('Acme')
    expect(root.parentId).toBeNull()
    expect(getCircles('Product')[0].parentId).toBe(root.id)
    expect(getCircles('Sales')[0].parentId).toBe(root.id)
    expect(getCircles('Designer')[0].parentId).toBe(getCircles('Product')[0].id)
    circles.forEach((circle, i) => {
      if (!circle.parentId) return
      const parentIndex = circles.findIndex((c) => c.id === circle.parentId)
      expect(parentIndex).toBeLessThan(i)
    })
    expect(roles.every((role) => role.orgId === 'org')).toBe(true)

    expect(getRole('Acme')).toMatchObject({
      purpose: 'Make work simple',
      domain: '- Brand\n- Website',
      accountabilities: '- Set the strategy\n- Share the results',
      // Custom field of the organization
      notes: '### Stratégie\n\nGrow in Europe  \nStay independent',
      checklist: '- [ ] Review the budget (monthly)',
    })
    expect(getRole('Product')?.purpose).toBe('Build "great" products, fast')
    expect(getRole('Designer')).toMatchObject({
      base: false,
      domain: '- Design system\n- Icons',
      accountabilities:
        '- Draw screens\n- Test with users\n- Review pull requests',
    })
  })

  it('shares governance roles, and makes their members leaders', () => {
    const { roles, getCircles, getRole, getMembers } = prepare()

    // The same role in the 3 circles
    const leaders = getCircles('Leader de Cercle')
    expect(leaders).toHaveLength(3)
    expect(new Set(leaders.map((c) => c.roleId)).size).toBe(1)
    expect(getRole('Leader de Cercle')).toMatchObject({
      base: true,
      parentLink: true,
      singleMember: true,
      purpose: 'Carry the purpose',
    })
    expect(getMembers('Leader de Cercle', 'Product')).toEqual(['Bob Durand'])
    // Missing governance roles are still available
    expect(roles.filter((r) => r.base)).toHaveLength(4)
  })

  it('lets several members hold a governance role', () => {
    const { getRole, getMembers } = prepare({
      assignments: [
        ...governanceCells.assignments,
        ['m-bob', 'Bob Durand', 'bob@skreo.net', 'c-root', '', 'r-root-lead'],
      ],
    })
    expect(getMembers('Leader de Cercle', 'Acme')).toEqual([
      'Alice Martin',
      'Bob Durand',
    ])
    expect(getRole('Leader de Cercle')?.singleMember).toBe(false)
  })

  it('creates members from assignments', () => {
    const { members, circleMembers, getMember, getMembers, getRole } = prepare()

    expect(members.map((m) => [m.name, m.inviteEmail, m.orgId])).toEqual([
      ['Alice Martin', 'alice@skreo.net', 'org'],
      ['Bob Durand', 'bob@skreo.net', 'org'],
      ['Chloé Petit', 'chloe@skreo.net', 'org'],
    ])
    expect(getMember('Alice Martin').id).toBeTruthy()

    expect(circleMembers).toHaveLength(6)
    // An assignment is kept after its planned end
    expect(getMembers('Designer')).toEqual(['Alice Martin', 'Bob Durand'])
    // Member of a circle without role
    expect(getMembers('Product')).toEqual(['Chloé Petit'])
    expect(
      circleMembers.find((cm) => cm.memberId === getMember('Chloé Petit').id)
    ).toMatchObject({ orgId: 'org', createdAt: '2024-04-01T00:00:00.000Z' })

    expect(getRole('Designer')?.notes).toBe(
      '### Scopes\n\n- Alice Martin (Mobile app)\n- Bob Durand (Website, "v2")'
    )
  })

  it('ignores duplicates and rows about unknown circles or roles', () => {
    const { members, circleMembers, decisions, roles } = prepare({
      assignments: [
        ...governanceCells.assignments,
        governanceCells.assignments[1],
        // Same email as another member
        ['m-zoe', 'Zoé Martin', 'Alice@skreo.net', 'c-sales', '', ''],
        ['m-dan', 'Dan Roux', 'dan@skreo.net', 'c-gone', '', ''],
        ['m-dan', 'Dan Roux', 'dan@skreo.net', 'c-root', '', 'r-gone'],
        ['', 'Nobody', 'nobody@skreo.net', 'c-root', '', ''],
      ],
      policies: [
        ...governanceCells.policies,
        ['c-gone', '', '', '', '', 'Lost', 'Text'],
        ['c-root', '', '', '', '', ' ', 'No title'],
      ],
      checklists: [
        ...itemsCells.checklists,
        ['c-gone', '', '', '', 'ACTIVE', 'DAILY', '', '', 'Lost'],
      ],
    })

    expect(members.map((m) => [m.name, m.inviteEmail])).toEqual([
      ['Alice Martin', 'alice@skreo.net'],
      ['Bob Durand', 'bob@skreo.net'],
      ['Chloé Petit', 'chloe@skreo.net'],
      ['Zoé Martin', undefined],
      ['Dan Roux', 'dan@skreo.net'],
    ])
    expect(circleMembers).toHaveLength(7)
    expect(decisions).toHaveLength(2)
    expect(roles.some((r) => r.checklist?.includes('Lost'))).toBe(false)
  })

  it('turns policies into decisions', () => {
    const { decisions, getCircles } = prepare()

    expect(decisions).toEqual([
      {
        orgId: 'org',
        circleId: getCircles('Acme')[0].id,
        title: 'Logo usage',
        description: [
          'Domain: Brand',
          'Ask before using the logo.',
          '- On the website\n- On printed documents',
          'See [https://example.com/brand](https://example.com/brand), please.',
        ].join('\n\n'),
      },
      {
        orgId: 'org',
        circleId: getCircles('Designer')[0].id,
        title: 'Design reviews',
        description: 'Every screen is reviewed.',
      },
    ])
  })

  it('adds checklists and metrics to their role', () => {
    const { getRole } = prepare({}, 'fr')

    expect(getRole('Designer')?.checklist).toBe(
      [
        // Assigned to all the members of the role
        '- [ ] Update the design system (hebdomadaire)',
        '- [ ] Run user tests (tous les deux mois)',
        '',
        '  With five users',
        '',
        '  Responsables : Bob Durand',
      ].join('\n')
    )
    // Archived items are left out
    expect(getRole('Product')?.checklist).toBe('')
    expect(getRole('Developer')?.indicators).toBe(
      [
        '- Active users (every full moon)',
        '',
        '  Counted on the last day',
        '',
        '  Responsables : Chloé Petit',
      ].join('\n')
    )
  })

  it('imports the org chart alone', () => {
    const { circles, members, circleMembers, decisions, roles } = prepare({
      assignments: undefined,
      policies: undefined,
      documents: undefined,
      checklists: undefined,
      metrics: undefined,
    })
    expect(circles).toHaveLength(9)
    expect([members, circleMembers, decisions]).toEqual([[], [], []])
    expect(roles.some((r) => r.checklist || r.indicators)).toBe(false)
  })
})
