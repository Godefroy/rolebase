import { getOrgPath } from '@rolebase/shared/helpers/getOrgPath'
import { TRPCError } from '@trpc/server'
import { randomUUID } from 'crypto'
import { Member_Role_Enum } from '../../../../gql'
import settings from '../../../../settings'
import { adminRequest } from '../../../../utils/adminRequest'
import { ImportFile, Importer } from '../utils/Importer'
import {
  CREATE_CIRCLES,
  CREATE_CIRCLES_MEMBERS,
  CREATE_DECISIONS,
  CREATE_MEMBERS,
  CREATE_ORG,
  CREATE_ROLES,
  GET_USER,
} from '../utils/graphql'
import { prepareStructure } from './prepareStructure'
import { prepareTables } from './prepareTables'
import { readTables } from './readTables'
import { parseTalkspiritStructure, TalkspiritStructure } from './structure'
import { getRootCircle, Tables } from './tables'

// Import the exports of Talkspirit (formerly Holaspirit):
// - Excel and CSV exports of the whole organization: org chart, members,
//   assignments and policies, with checklists and metrics when their own
//   export is provided
// - JSON export of the architect mode: org chart only
export class TalkspiritImporter extends Importer {
  async importFiles(files: ImportFile[], lang: string): Promise<string> {
    // Everything is read and checked before the organization is created
    const source = await readSource(files)
    const name =
      'structure' in source
        ? source.structure.root.name
        : getRootCircle(source.tables).circle_name

    const { user } = await adminRequest(GET_USER, { id: this.userId })
    if (!user) {
      throw new TRPCError({ code: 'BAD_REQUEST', message: 'User not found' })
    }

    // Create org
    const orgResult = await adminRequest(CREATE_ORG, { name: name.trim() })
    const orgId = orgResult.insert_org_one!.id

    const { roles, circles, members, circleMembers, decisions } =
      'structure' in source
        ? prepareStructure(
            source.structure,
            orgId,
            `${settings.url}${getOrgPath({ id: orgId })}`
          )
        : prepareTables(source.tables, orgId, lang)

    // The user owns the organization, as the member who has their email
    let owner = members.find(
      (member) =>
        !!user.email &&
        member.inviteEmail?.toLowerCase() === user.email.toLowerCase()
    )
    if (!owner) {
      owner = {
        id: randomUUID(),
        orgId,
        name: user.displayName,
        inviteEmail: user.email,
      }
      members.push(owner)
    }
    owner.userId = this.userId
    owner.role = Member_Role_Enum.Owner

    await adminRequest(CREATE_MEMBERS, { members })
    await adminRequest(CREATE_ROLES, { roles })
    await adminRequest(CREATE_CIRCLES, { circles })
    if (circleMembers.length !== 0) {
      await adminRequest(CREATE_CIRCLES_MEMBERS, { circleMembers })
    }
    if (decisions.length !== 0) {
      await adminRequest(CREATE_DECISIONS, {
        decisions: decisions.map((decision) => ({
          ...decision,
          memberId: owner.id,
        })),
      })
    }

    return orgId
  }
}

// The format is detected from the content of the files
async function readSource(
  files: ImportFile[]
): Promise<{ structure: TalkspiritStructure } | { tables: Tables }> {
  for (const file of files) {
    const structure = parseTalkspiritStructure(file.data)
    if (!structure) continue
    if (files.length !== 1) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'The JSON export is imported on its own',
      })
    }
    return { structure }
  }
  return { tables: await readTables(files) }
}
