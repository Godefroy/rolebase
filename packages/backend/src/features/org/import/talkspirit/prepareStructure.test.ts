import { describe, expect, it } from 'vitest'
import { prepareStructure } from './prepareStructure'
import { TalkspiritNode, parseTalkspiritStructure } from './structure'

const orgUrl = 'https://rolebase.test/orgs/org'

const text = (value: string, styles = {}) => ({
  type: 'text',
  text: value,
  styles,
})
const block = (type: string, content: unknown[], children: unknown[] = []) => ({
  type,
  props: {},
  content,
  children,
})
const paragraph = (value: string) =>
  JSON.stringify([block('paragraph', [text(value)])])

function role(id: string, name: string, data: Partial<TalkspiritNode> = {}) {
  return { type: 'ROLE', id, name, ...data } as TalkspiritNode
}

function prepare(root: Partial<TalkspiritNode>) {
  const { roles, circles } = prepareStructure(
    { root: { type: 'CIRCLE', id: 'root', name: 'Acme', ...root } },
    'org',
    orgUrl
  )
  const getCircles = (name: string) =>
    circles.filter((c) => roles.find((r) => r.id === c.roleId)?.name === name)
  const getRole = (name: string) =>
    roles.find((r) => r.id === getCircles(name)[0]?.roleId)
  return { roles, circles, getCircles, getRole }
}

describe('prepareStructure', () => {
  it('keeps the hierarchy, with parents first and homonyms apart', () => {
    const { circles, getCircles } = prepare({
      children: [
        {
          type: 'CIRCLE',
          id: 'a',
          name: 'Product',
          children: [role('a1', 'Emails')],
        },
        {
          type: 'CIRCLE',
          id: 'b',
          name: 'Sales',
          children: [role('b1', 'Emails')],
        },
      ],
    })

    expect(circles).toHaveLength(5)
    const [root] = getCircles('Acme')
    expect(root.parentId).toBeNull()
    expect(getCircles('Product')[0].parentId).toBe(root.id)
    expect(getCircles('Emails').map((c) => c.parentId)).toEqual([
      getCircles('Product')[0].id,
      getCircles('Sales')[0].id,
    ])
    circles.forEach((circle, i) => {
      if (!circle.parentId) return
      const parentIndex = circles.findIndex((c) => c.id === circle.parentId)
      expect(parentIndex).toBeLessThan(i)
    })
  })

  it('converts rich texts to markdown', () => {
    const { getRole, getCircles } = prepare({
      purpose: JSON.stringify([
        block('paragraph', [text('Help '), text('everyone', { bold: true })]),
        block('paragraph', []),
        block('paragraph', [
          {
            type: 'link',
            href: 'https://example.com',
            content: [text('our charter')],
          },
          {
            type: 'link',
            href: 'javascript:alert(1)',
            content: [text(' unsafe')],
          },
        ]),
      ]),
      accountabilities: [
        JSON.stringify([
          block('paragraph', [
            text('Work with '),
            {
              type: 'mention',
              props: {
                entityId: 'a',
                entityType: 'ROLE',
                userName: 'Old name',
              },
            },
            text(' and '),
            {
              type: 'mention',
              props: { entityId: 'gone', userName: 'Archived role' },
            },
          ]),
        ]),
        JSON.stringify([
          block(
            'bulletListItem',
            [text('One')],
            [block('bulletListItem', [text('Nested')])]
          ),
          block('bulletListItem', [text('Two')]),
        ]),
        'Plain text',
        paragraph(''),
      ],
      domains: [paragraph('Website')],
      customFields: [
        { key: 'strategy', value: paragraph('Grow') },
        { key: 'budget', value: 1000 },
        { key: 'empty', value: null },
      ],
      children: [role('a', 'Emails')],
    })

    const root = getRole('Acme')!
    expect(root.purpose).toBe(
      'Help **everyone**\n\n[our charter](https://example.com) unsafe'
    )
    expect(root.accountabilities).toBe(
      [
        `- Work with [Emails](${orgUrl}/roles?circleId=${getCircles('Emails')[0].id}) and Archived role`,
        '- One',
        '  - Nested',
        '- Two',
        '- Plain text',
      ].join('\n')
    )
    expect(root.domain).toBe('- Website')
    expect(root.notes).toBe('### Stratégie\n\nGrow\n\n### budget\n\n1000')
  })

  it('shares governance roles, unless their content is specific', () => {
    const data = { purpose: paragraph('Same') }
    const { roles, getCircles } = prepare({
      children: [
        role('1', 'Facilitateur.rice', { purpose: paragraph('Other') }),
        role('2', 'Facilitateur.rice', data),
        role('3', 'Facilitateur.rice', data),
        role('4', 'Second Lien'),
      ],
    })

    const facilitators = roles.filter((r) => r.name === 'Facilitateur.rice')
    expect(facilitators.map((r) => [r.base, r.purpose])).toEqual([
      [true, 'Same'],
      [false, 'Other'],
    ])
    expect(getCircles('Facilitateur.rice').map((c) => c.roleId)).toEqual([
      facilitators[1].id,
      facilitators[0].id,
      facilitators[0].id,
    ])
    expect(roles.find((r) => r.name === 'Second Lien')).toMatchObject({
      base: true,
      parentLink: true,
    })
    // Missing governance roles are still available
    expect(roles.filter((r) => r.base)).toHaveLength(4)
  })
})

describe('parseTalkspiritStructure', () => {
  const parse = (value: string) => parseTalkspiritStructure(Buffer.from(value))

  it('ignores files that are not JSON', () => {
    expect(parse('PK\u0003\u0004')).toBeUndefined()
  })

  it('accepts a structure export', () => {
    const data = { version: 3, root: role('1', 'Acme') }
    expect(parse(`\uFEFF${JSON.stringify(data)}`)).toEqual(data)
  })

  it.each([
    '{',
    '[]',
    '{"root":null}',
    '{"root":{"type":"CIRCLE","id":"1"}}',
    '{"root":{"type":"CIRCLE","id":"1","name":"Acme","children":[null]}}',
  ])('refuses %s', (value) => {
    expect(() => parse(value)).toThrow()
  })
})
