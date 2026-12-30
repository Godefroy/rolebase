import { randomUUID } from 'crypto'
import {
  blocksListToMarkdown,
  blocksToMarkdown,
  ResolveMention,
} from './blocksToMarkdown'
import { OrgChartNode, PreparedOrg, prepareOrgChart } from './orgChart'
import { TalkspiritNode, TalkspiritStructure } from './structure'

const customFieldsTitles: Record<string, string> = {
  strategy: 'Stratégie',
}

// Convert the JSON export to the rows of a new organization.
// It holds the org chart only: no members, no assignments.
export function prepareStructure(
  structure: TalkspiritStructure,
  orgId: string,
  orgUrl: string
): PreparedOrg {
  // Choose new ids first, as mentions can point to any circle
  const nodes = new Map<string, { name: string; circleId: string }>()
  const nodesIds = new Map<TalkspiritNode, string>()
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

  const convertNode = (node: TalkspiritNode): OrgChartNode => ({
    circleId: nodesIds.get(node)!,
    isRole: node.type === 'ROLE',
    content: {
      name: node.name.trim(),
      purpose: blocksToMarkdown(node.purpose, resolveMention),
      domain: blocksListToMarkdown(node.domains ?? [], resolveMention),
      accountabilities: blocksListToMarkdown(
        node.accountabilities ?? [],
        resolveMention
      ),
      checklist: '',
      indicators: '',
      notes: (node.customFields ?? [])
        .flatMap(({ key, value }) => {
          const text = blocksToMarkdown(value, resolveMention)
          return text
            ? [`### ${customFieldsTitles[key] ?? key}\n\n${text}`]
            : []
        })
        .join('\n\n'),
    },
    children: (node.children ?? []).map(convertNode),
  })

  return {
    ...prepareOrgChart(convertNode(structure.root), orgId),
    members: [],
    circleMembers: [],
    decisions: [],
  }
}

function visitNodes(
  node: TalkspiritNode,
  visit: (node: TalkspiritNode) => void
) {
  visit(node)
  node.children?.forEach((child) => visitNodes(child, visit))
}
