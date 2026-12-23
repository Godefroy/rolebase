import { Invoice } from '@rolebase/shared/model/subscription'
import * as yup from 'yup'
import { Member_Role_Enum } from '../../gql'
import { guardOrg } from '../../guards/guardOrg'
import { authedProcedure } from '../../trpc/authedProcedure'
import { formatInvoice } from './utils/formatStripe'
import { getOrgSubscription } from './utils/getOrgSubscription'
import {
  getStripeCustomerInvoices,
  isStripeInvoicePaymentProcessing,
} from './utils/stripe'

export default authedProcedure
  .input(
    yup.object().shape({
      orgId: yup.string().required(),
    })
  )
  .query(async (opts): Promise<Invoice[]> => {
    const { orgId } = opts.input

    await guardOrg(orgId, Member_Role_Enum.Owner, opts.ctx)

    const orgSubscription = await getOrgSubscription(orgId)
    if (!orgSubscription) return []

    const invoices = await getStripeCustomerInvoices(
      orgSubscription.stripeCustomerId
    )
    return Promise.all(
      invoices.map(async (invoice) =>
        formatInvoice(
          invoice,
          invoice.status === 'open' &&
            (await isStripeInvoicePaymentProcessing(invoice.id))
        )
      )
    )
  })
