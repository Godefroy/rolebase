import { getSeedRoles } from '@rolebase/shared/seeds/roles'
import { randomUUID } from 'crypto'
import { Circle_Insert_Input, Role_Insert_Input } from '../../../../gql'
import {
  blocksListToMarkdown,
  blocksToMarkdown,
  ResolveMention,
} from './blocksToMarkdown'
import { HolaspiritNode, HolaspiritStructure } from './structure'

// Names of the governance roles repeated in each circle, by seed role
const seedRolesPatterns: Record<string, RegExp> = {
  Leader: /^(leader (de|du) cercle|circle lead(er)?|premier lien|lead link)$/i,
  Représentant:
    /^(représentante?(\.e|·e)? (de|du) cercle|circle rep(resentative)?|second lien|rep link)$/i,
  Facilitateur: /^(facilitateur([.·]?rice)?|facilitatrice|facilitator)$/i,
  Secrétaire: /^(secrétaire|secretary)$/i,
}

const customFieldsTitles: Record<string, string> = {
  strategy: 'Stratégie',
}

// Convert the org chart to roles and circles ready to be inserted.
// Circles are sorted parents first.
export function prepareStructure(
  structure: HolaspiritStructure,
  orgId: string,
  orgUrl: string
): { roles: Role_Insert_Input[]; circles: Circle_Insert_Input[] } {
  // Choose new ids first, as mentions can point to any circle
  const nodes = new Map<string, { name: string; circleId: string }>()
  const nodesIds = new Map<HolaspiritNode, string>()
  visitNodes(structure.root, (node) => {
    const circleId = randomUUID()
    nodesIds.set(node, circleId)
    nodes.set(node.id, { name: node.name, circleId })
  })

  const resolveMention: ResolveMention = (entityId) => {
    const node = nodes.get(entityId)
    return (
      node && {
        name: node.name,
        url: `${orgUrl}/roles?circleId=${node.circleId}`,
      }
    )
  }

  const contents = new Map<HolaspiritNode, RoleContent>()
  visitNodes(structure.root, (node) =>
    contents.set(node, prepareRoleContent(node, resolveMention))
  )

  // Create one base role by governance role, with its most frequent content
  const roles: Role_Insert_Input[] = []
  const seedByNode = new Map<HolaspiritNode, Role_Insert_Input>()
  const baseRoleIds = new Map<string, string>() // <seed name>#<content> => roleId
  for (const seedRole of getSeedRoles(orgId)) {
    const seedNodes = [...contents.keys()].filter(
      (node) =>
        node.type === 'ROLE' &&
        !node.children?.length &&
        seedRolesPatterns[seedRole.name]?.test(node.name.trim())
    )
    for (const node of seedNodes) seedByNode.set(node, seedRole)

    const content = getMostFrequent(seedNodes.map((n) => contents.get(n)!))
    const id = randomUUID()
    roles.push({ ...seedRole, ...content, id })
    if (content) {
      baseRoleIds.set(`${seedRole.name}#${JSON.stringify(content)}`, id)
    }
  }

  const circles: Circle_Insert_Input[] = []
  visitNodes(structure.root, (node, parent) => {
    const content = contents.get(node)!
    const seedRole = seedByNode.get(node)

    let roleId =
      seedRole && baseRoleIds.get(`${seedRole.name}#${JSON.stringify(content)}`)
    if (!roleId) {
      // A governance role with a specific content gets its own role
      roleId = randomUUID()
      roles.push({ ...seedRole, orgId, ...content, id: roleId, base: false })
    }

    circles.push({
      id: nodesIds.get(node),
      orgId,
      roleId,
      parentId: parent ? nodesIds.get(parent) : null,
    })
  })

  return { roles, circles }
}

type RoleContent = Required<
  Pick<
    Role_Insert_Input,
    'name' | 'purpose' | 'domain' | 'accountabilities' | 'notes'
  >
>

function prepareRoleContent(
  node: HolaspiritNode,
  resolveMention: ResolveMention
): RoleContent {
  const notes = (node.customFields ?? []).flatMap(({ key, value }) => {
    const text = blocksToMarkdown(value, resolveMention)
    return text ? [`### ${customFieldsTitles[key] ?? key}\n\n${text}`] : []
  })

  return {
    name: node.name.trim(),
    purpose: blocksToMarkdown(node.purpose, resolveMention),
    domain: blocksListToMarkdown(node.domains ?? [], resolveMention),
    accountabilities: blocksListToMarkdown(
      node.accountabilities ?? [],
      resolveMention
    ),
    notes: notes.join('\n\n'),
  }
}

function visitNodes(
  node: HolaspiritNode,
  visit: (node: HolaspiritNode, parent?: HolaspiritNode) => void,
  parent?: HolaspiritNode
) {
  visit(node, parent)
  node.children?.forEach((child) => visitNodes(child, visit, node))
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
