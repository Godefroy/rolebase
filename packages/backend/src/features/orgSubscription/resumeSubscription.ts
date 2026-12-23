import { TRPCError } from '@trpc/server'
import * as yup from 'yup'
import { Member_Role_Enum } from '../../gql'
import { guardOrg } from '../../guards/guardOrg'
import { authedProcedure } from '../../trpc/authedProcedure'
import { getOrgStripeIds } from './utils/getOrgSubscription'
import { getStripeSubscription, resumeStripeSubscription } from './utils/stripe'

export default authedProcedure
  .input(
    yup.object().shape({
      orgId: yup.string().required(),
    })
  )
  .mutation(async (opts): Promise<void> => {
    const { orgId } = opts.input

    await guardOrg(orgId, Member_Role_Enum.Owner, opts.ctx)

    const { subscriptionId } = await getOrgStripeIds(orgId)
    const subscription = await getStripeSubscription(subscriptionId)
    if (!subscription) throw new TRPCError({ code: 'NOT_FOUND' })

    await resumeStripeSubscription(subscription)
  })
