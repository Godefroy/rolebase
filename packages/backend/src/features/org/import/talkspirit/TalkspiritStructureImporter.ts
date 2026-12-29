import { getOrgPath } from '@rolebase/shared/helpers/getOrgPath'
import { TRPCError } from '@trpc/server'
import { Member_Role_Enum } from '../../../../gql'
import settings from '../../../../settings'
import { adminRequest } from '../../../../utils/adminRequest'
import {
  CREATE_CIRCLES,
  CREATE_MEMBERS,
  CREATE_ORG,
  CREATE_ROLES,
  GET_USER,
} from '../utils/graphql'
import { prepareStructure } from './prepareStructure'
import { TalkspiritStructure } from './structure'

// Import the JSON export of Talkspirit: the org chart, without members
export class TalkspiritStructureImporter {
  constructor(private userId: string) {}

  async importStructure(structure: TalkspiritStructure): Promise<string> {
    const { user } = await adminRequest(GET_USER, { id: this.userId })
    if (!user) {
      throw new TRPCError({ code: 'BAD_REQUEST', message: 'User not found' })
    }

    // Create org
    const orgResult = await adminRequest(CREATE_ORG, {
      name: structure.root.name,
    })
    const orgId = orgResult.insert_org_one!.id

    // Create org chart
    const orgUrl = `${settings.url}${getOrgPath({ id: orgId })}`
    const { roles, circles } = prepareStructure(structure, orgId, orgUrl)
    await adminRequest(CREATE_ROLES, { roles })
    await adminRequest(CREATE_CIRCLES, { circles })

    // Create the only known member
    await adminRequest(CREATE_MEMBERS, {
      members: [
        {
          orgId,
          name: user.displayName,
          userId: this.userId,
          inviteEmail: user.email,
          role: Member_Role_Enum.Owner,
        },
      ],
    })

    return orgId
  }
}
