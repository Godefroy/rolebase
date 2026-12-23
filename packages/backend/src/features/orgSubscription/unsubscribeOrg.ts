import { isSubscriptionActive } from '@rolebase/shared/model/subscription'
import { TRPCError } from '@trpc/server'
import * as yup from 'yup'
import { Member_Role_Enum } from '../../gql'
import { guardOrg } from '../../guards/guardOrg'
import { authedProcedure } from '../../trpc/authedProcedure'
import { dateFromSeconds } from './utils/dateFromSeconds'
import { getOrgStripeIds } from './utils/getOrgSubscription'
import { cancelStripeSubscriptionAtPeriodEnd } from './utils/stripe'

export default authedProcedure
  .input(
    yup.object().shape({
      orgId: yup.string().required(),
    })
  )
  .mutation(async (opts): Promise<{ cancelAt: string }> => {
    const { orgId } = opts.input

    await guardOrg(orgId, Member_Role_Enum.Owner, opts.ctx)

    const { subscriptionId, status } = await getOrgStripeIds(orgId)
    if (!isSubscriptionActive(status)) {
      throw new TRPCError({ code: 'NOT_FOUND' })
    }

    const { cancel_at, items } =
      await cancelStripeSubscriptionAtPeriodEnd(subscriptionId)

    return {
      cancelAt: dateFromSeconds(cancel_at ?? items.data[0].current_period_end),
    }
  })
