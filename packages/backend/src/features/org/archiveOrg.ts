import * as yup from 'yup'
import { gql, Member_Role_Enum } from '../../gql'
import { guardOrg } from '../../guards/guardOrg'
import { authedProcedure } from '../../trpc/authedProcedure'
import { adminRequest } from '../../utils/adminRequest'
import { cancelOrgSubscriptions } from '../deletion/utils/orgDeletion'

export default authedProcedure
  .input(
    yup.object().shape({
      orgId: yup.string().required(),
    })
  )
  .mutation(async (opts): Promise<string> => {
    const { orgId } = opts.input

    await guardOrg(orgId, Member_Role_Enum.Owner, opts.ctx)

    await cancelOrgSubscriptions([orgId])

    await adminRequest(ARCHIVE_ORG, {
      orgId,
      archivedAt: new Date().toISOString(),
    })

    return orgId
  })

const ARCHIVE_ORG = gql(`
  mutation archiveOrg($orgId: uuid!, $archivedAt: timestamptz!) {
    update_org_by_pk(pk_columns: {id: $orgId}, _set: {archivedAt: $archivedAt}) {
      id
    }
  }`)
