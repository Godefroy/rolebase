import { UpcomingInvoice } from '@rolebase/shared/model/subscription'
import * as yup from 'yup'
import { Member_Role_Enum } from '../../gql'
import { guardOrg } from '../../guards/guardOrg'
import { authedProcedure } from '../../trpc/authedProcedure'
import { formatUpcomingInvoice } from './utils/formatStripe'
import { getOrgStripeIds } from './utils/getOrgSubscription'
import { getStripeUpcomingInvoice } from './utils/stripe'

export default authedProcedure
  .input(
    yup.object().shape({
      orgId: yup.string().required(),
    })
  )
  .query(async (opts): Promise<UpcomingInvoice | null> => {
    const { orgId } = opts.input

    await guardOrg(orgId, Member_Role_Enum.Owner, opts.ctx)

    const { subscriptionId } = await getOrgStripeIds(orgId)
    const invoice = await getStripeUpcomingInvoice(subscriptionId)
    return invoice && formatUpcomingInvoice(invoice)
  })
