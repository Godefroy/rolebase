import * as yup from 'yup'
import { Member_Role_Enum } from '../../gql'
import { guardOrg } from '../../guards/guardOrg'
import { authedProcedure } from '../../trpc/authedProcedure'
import { getOrgStripeIds } from './utils/getOrgSubscription'
import { createStripeSetupIntent } from './utils/stripe'

export default authedProcedure
  .input(
    yup.object().shape({
      orgId: yup.string().required(),
    })
  )
  .mutation(async (opts): Promise<{ clientSecret: string }> => {
    const { orgId } = opts.input

    await guardOrg(orgId, Member_Role_Enum.Owner, opts.ctx)

    const { customerId } = await getOrgStripeIds(orgId)
    const intent = await createStripeSetupIntent(customerId)

    return { clientSecret: intent.client_secret! }
  })
