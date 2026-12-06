import {
  getOrgDataFromSpec,
  type OrgChartSpec,
} from '@rolebase/graph/demo'
import type { OrgData } from '@rolebase/shared/model/OrgData'

// Real org charts of client cases, shown interactively in their pages. Each
// lives in `src/content/client-cases/<slug>/org-chart/`: `org-chart.json`
// (an OrgChartSpec) and one `<member id>.jpg` picture per member.
const specs = import.meta.glob<OrgChartSpec>(
  '../content/client-cases/*/org-chart/org-chart.json',
  { eager: true, import: 'default' }
)
const pictures = import.meta.glob<string>(
  '../content/client-cases/*/org-chart/*.jpg',
  { eager: true, query: '?url', import: 'default' }
)

export function getClientCaseOrgData(slug: string): OrgData {
  const dir = `../content/client-cases/${slug}/org-chart`
  const spec = specs[`${dir}/org-chart.json`]
  if (!spec) throw new Error(`No org chart for client case "${slug}"`)
  return getOrgDataFromSpec({
    ...spec,
    members: spec.members.map((member) => ({
      ...member,
      picture: pictures[`${dir}/${member.id}.jpg`],
    })),
  })
}
