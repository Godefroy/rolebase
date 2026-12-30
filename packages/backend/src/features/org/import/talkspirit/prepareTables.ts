import { randomUUID } from 'crypto'
import i18n from '../../../../i18n'
import { createListItem, createText, Doc, serialize } from './markdownDoc'
import { OrgChartNode, PreparedOrg, prepareOrgChart } from './orgChart'
import { linesToMarkdown, textToDoc, textToMarkdown } from './plainText'
import { getRootCircle, Row, Tables } from './tables'

// Columns of the circles and roles tables.
// Any other column is a custom field of the organization.
const structureColumns = new Set([
  'circle_id',
  'circle_name',
  'parent_circle_id',
  'parent_circle_name',
  'decision_makers',
  'other_members',
  'roles',
  'sub_circles',
  'role_id',
  'role_name',
  'from_template',
  'hiring',
  'has_holders',
  'created_at',
  'purpose',
  'domains',
  'accountabilities',
  'extra_domains',
  'extra_accountabilities',
])

// Convert the tables of the Excel and CSV exports to the rows of a new
// organization. Texts added by the import are written in the given language.
export function prepareTables(
  tables: Tables,
  orgId: string,
  lang: string
): PreparedOrg {
  const t = (key: string, options?: Record<string, unknown>) =>
    i18n.t(`import.talkspirit.${key}`, { lng: lang, ...options })

  // The export has no table of members: they are those of the assignments
  const members = new Map<string, { id: string; name: string }>()
  const emails = new Set<string>()
  const preparedMembers: PreparedOrg['members'] = []
  for (const row of tables.assignments ?? []) {
    const email = get(row, 'member_email')
    const name = get(row, 'member_display_name') || email
    if (!row.member_id || !name || members.has(row.member_id)) continue

    const member = { id: randomUUID(), name }
    members.set(row.member_id, member)
    preparedMembers.push({
      ...member,
      orgId,
      // An email is the invitation of one member only
      inviteEmail:
        email && !emails.has(email.toLowerCase()) ? email : undefined,
    })
    emails.add(email.toLowerCase())
  }

  // Assignments by circle or role, without duplicates
  const assignments = new Map<string, Row[]>()
  for (const row of tables.assignments ?? []) {
    const rows = getGroup(assignments, getTargetKey(row))
    if (
      members.has(row.member_id) &&
      !rows.some((r) => r.member_id === row.member_id)
    ) {
      rows.push(row)
    }
  }
  const getMembersNames = (rows: Row[]) =>
    new Set(rows.map((row) => members.get(row.member_id)!.name))

  const checklists = groupByTarget(tables.checklists)
  const metrics = groupByTarget(tables.metrics)

  // Checklist or indicators of a role, as a list
  const prepareItems = (rows: Row[], holders: Set<string>, tasks: boolean) => {
    const items = rows
      .filter(
        (row) => get(row, 'title') && !/^archived$/i.test(get(row, 'status'))
      )
      .map((row) => {
        const recurrence = get(row, 'recurrence')
        const title = recurrence
          ? `${get(row, 'title')} (${t(`recurrence.${recurrence}`, {
              defaultValue: recurrence.toLowerCase().replace(/_/g, ' '),
            })})`
          : get(row, 'title')

        // People in charge are those of the role, unless told otherwise
        const assignees = get(row, 'assignees')
          .split('\n')
          .map((name) => name.trim())
          .filter(Boolean)
        const isSpecific =
          assignees.length !== holders.size ||
          assignees.some((name) => !holders.has(name))

        return createListItem(
          [
            { type: 'paragraph', content: createText(title) },
            ...textToDoc(row.description),
            ...textToDoc(row.links),
            ...(assignees.length !== 0 && isSpecific
              ? [
                  {
                    type: 'paragraph',
                    content: createText(
                      t('assignees', { names: assignees.join(', ') })
                    ),
                  },
                ]
              : []),
          ],
          tasks ? false : undefined
        )
      })
    if (items.length === 0) return ''
    return serialize([
      { type: tasks ? 'taskList' : 'bulletList', content: items },
    ])
  }

  const circlesIds = new Map<string, string>() // <target key> => circleId

  const createNode = (
    row: Row,
    name: string,
    // Members in charge of the items that have no specific assignees
    holders: Set<string>,
    children: OrgChartNode[] = []
  ): OrgChartNode => {
    const key = getTargetKey(row)
    const circleId = randomUUID()
    circlesIds.set(key, circleId)

    const notes = Object.keys(row).flatMap((column) => {
      if (structureColumns.has(column)) return []
      const text = textToMarkdown(row[column])
      return text ? [`### ${column}\n\n${text}`] : []
    })

    // What each member does in the role
    const scopes = (assignments.get(key) ?? [])
      .filter((r) => get(r, 'scope'))
      .map((r) =>
        createListItem([
          {
            type: 'paragraph',
            content: createText(
              `${members.get(r.member_id)!.name} (${get(r, 'scope')})`
            ),
          },
        ])
      )
    if (scopes.length !== 0) {
      const list = serialize([{ type: 'bulletList', content: scopes }])
      notes.push(`### ${t('scopes')}\n\n${list}`)
    }

    return {
      circleId,
      isRole: !!row.role_id,
      content: {
        name,
        purpose: textToMarkdown(row.purpose),
        domain: linesToMarkdown(row.domains, row.extra_domains),
        accountabilities: linesToMarkdown(
          row.accountabilities,
          row.extra_accountabilities
        ),
        checklist: prepareItems(checklists.get(key) ?? [], holders, true),
        indicators: prepareItems(metrics.get(key) ?? [], holders, false),
        notes: notes.join('\n\n'),
      },
      children,
    }
  }

  const createCircleNode = (circle: Row): OrgChartNode =>
    createNode(
      circle,
      circle.circle_name.trim(),
      getMembersNames(
        (tables.assignments ?? []).filter(
          (row) =>
            row.circle_id === circle.circle_id && members.has(row.member_id)
        )
      ),
      [
        ...(tables.roles ?? [])
          .filter((role) => role.circle_id === circle.circle_id)
          .map((role) =>
            createNode(
              role,
              role.role_name.trim(),
              getMembersNames(assignments.get(getTargetKey(role)) ?? [])
            )
          ),
        ...(tables.circles ?? [])
          .filter((child) => child.parent_circle_id === circle.circle_id)
          .map(createCircleNode),
      ]
    )

  const { roles, circles } = prepareOrgChart(
    createCircleNode(getRootCircle(tables)),
    orgId
  )

  const circleMembers: PreparedOrg['circleMembers'] = []
  for (const [key, rows] of assignments) {
    const circleId = circlesIds.get(key)
    if (!circleId) continue
    for (const row of rows) {
      circleMembers.push({
        orgId,
        circleId,
        memberId: members.get(row.member_id)!.id,
        createdAt: parseDate(get(row, 'since')),
      })
    }

    // A governance role held by several members can't be limited to one
    const roleId = circles.find((circle) => circle.id === circleId)?.roleId
    const role = roles.find((r) => r.id === roleId)
    if (role && rows.length > 1) role.singleMember = false
  }

  // Policies become decisions
  const decisions: PreparedOrg['decisions'] = []
  for (const row of tables.policies ?? []) {
    const circleId = circlesIds.get(getTargetKey(row))
    const title = get(row, 'policy')
    if (!circleId || !title) continue

    const domain = get(row, 'domain').replace(/\s+/g, ' ')
    const description: Doc[] = [
      ...(domain
        ? [
            {
              type: 'paragraph',
              content: createText(t('policyDomain', { domain })),
            },
          ]
        : []),
      ...textToDoc(row.description),
    ]
    decisions.push({
      orgId,
      circleId,
      title,
      description: serialize(description),
    })
  }

  return { roles, circles, members: preparedMembers, circleMembers, decisions }
}

function get(row: Row, column: string): string {
  return (row[column] ?? '').trim()
}

// A row is about a role, or about its circle when it has no role
function getTargetKey(row: Row): string {
  return row.role_id ? `role:${row.role_id}` : `circle:${row.circle_id}`
}

function groupByTarget(rows: Row[] = []): Map<string, Row[]> {
  const groups = new Map<string, Row[]>()
  for (const row of rows) getGroup(groups, getTargetKey(row)).push(row)
  return groups
}

function getGroup(groups: Map<string, Row[]>, key: string): Row[] {
  let group = groups.get(key)
  if (!group) {
    group = []
    groups.set(key, group)
  }
  return group
}

function parseDate(value: string): string | undefined {
  const date = value ? new Date(value) : undefined
  return date && !isNaN(date.getTime()) ? date.toISOString() : undefined
}
