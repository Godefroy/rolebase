import { getSeedRoles } from '@rolebase/shared/seeds/roles'
import { randomUUID } from 'crypto'
import {
  Circle_Insert_Input,
  Circle_Member_Insert_Input,
  Decision_Insert_Input,
  Member_Insert_Input,
  Role_Insert_Input,
} from '../../../../gql'

// Rows to insert in a new organization, whatever the format of the export.
// Circles are sorted parents first.
export interface PreparedOrg {
  roles: Role_Insert_Input[]
  circles: Circle_Insert_Input[]
  // Each member has an id, and an invitation email when it is known
  members: Member_Insert_Input[]
  circleMembers: Circle_Member_Insert_Input[]
  // Their author is set at insertion
  decisions: Decision_Insert_Input[]
}

export interface RoleContent {
  name: string
  purpose: string
  domain: string
  accountabilities: string
  checklist: string
  indicators: string
  notes: string
}

// Circle or role of the org chart
export interface OrgChartNode {
  // Id of the circle to create
  circleId: string
  // A role, as opposed to a circle that holds roles
  isRole: boolean
  content: RoleContent
  children: OrgChartNode[]
}

// Names of the governance roles repeated in each circle, by seed role
const seedRolesPatterns: Record<string, RegExp> = {
  Leader: /^(leader (de|du) cercle|circle lead(er)?|premier lien|lead link)$/i,
  Représentant:
    /^(représentante?(\.e|·e)? (de|du) cercle|circle rep(resentative)?|second lien|rep link)$/i,
  Facilitateur: /^(facilitateur([.·]?rice)?|facilitatrice|facilitator)$/i,
  Secrétaire: /^(secrétaire|secretary)$/i,
}

// Convert an org chart to roles and circles ready to be inserted
export function prepareOrgChart(
  root: OrgChartNode,
  orgId: string
): Pick<PreparedOrg, 'roles' | 'circles'> {
  const nodes: OrgChartNode[] = []
  visitNodes(root, (node) => nodes.push(node))

  // Create one base role by governance role, with its most frequent content
  const roles: Role_Insert_Input[] = []
  const seedByNode = new Map<OrgChartNode, Role_Insert_Input>()
  const baseRoleIds = new Map<string, string>() // <seed name>#<content> => roleId
  for (const seedRole of getSeedRoles(orgId)) {
    const seedNodes = nodes.filter(
      (node) =>
        node.isRole &&
        node.children.length === 0 &&
        seedRolesPatterns[seedRole.name]?.test(node.content.name)
    )
    for (const node of seedNodes) seedByNode.set(node, seedRole)

    const content = getMostFrequent(seedNodes.map((n) => n.content))
    const id = randomUUID()
    roles.push({ ...seedRole, ...content, id })
    if (content) {
      baseRoleIds.set(`${seedRole.name}#${JSON.stringify(content)}`, id)
    }
  }

  const circles: Circle_Insert_Input[] = []
  visitNodes(root, (node, parent) => {
    const seedRole = seedByNode.get(node)

    let roleId =
      seedRole &&
      baseRoleIds.get(`${seedRole.name}#${JSON.stringify(node.content)}`)
    if (!roleId) {
      // A governance role with a specific content gets its own role
      roleId = randomUUID()
      roles.push({
        ...seedRole,
        orgId,
        ...node.content,
        id: roleId,
        base: false,
      })
    }

    circles.push({
      id: node.circleId,
      orgId,
      roleId,
      parentId: parent ? parent.circleId : null,
    })
  })

  return { roles, circles }
}

function visitNodes(
  node: OrgChartNode,
  visit: (node: OrgChartNode, parent?: OrgChartNode) => void,
  parent?: OrgChartNode
) {
  visit(node, parent)
  node.children.forEach((child) => visitNodes(child, visit, node))
}

function getMostFrequent<T>(values: T[]): T | undefined {
  const counts = new Map<string, { value: T; count: number }>()
  for (const value of values) {
    const key = JSON.stringify(value)
    const entry = counts.get(key)
    if (entry) entry.count++
    else counts.set(key, { value, count: 1 })
  }
  return [...counts.values()].sort((a, b) => b.count - a.count)[0]?.value
}
