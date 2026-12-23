import {
  isSubscriptionActive,
  Subscription,
} from '@rolebase/shared/model/subscription'
import * as yup from 'yup'
import {
  Member_Role_Enum,
  OrgSubscriptionFragment,
  Subscription_Payment_Status_Enum,
} from '../../gql'
import { guardOrg } from '../../guards/guardOrg'
import { authedProcedure } from '../../trpc/authedProcedure'
import { captureError } from '../../utils/sentry'
import { dateFromSeconds } from './utils/dateFromSeconds'
import { formatUpcomingInvoice } from './utils/formatStripe'
import { getOrgSubscription } from './utils/getOrgSubscription'
import {
  ensureStripeDefaultPaymentMethod,
  getStripeCustomerWithPaymentMethod,
  getStripeSubscription,
  getStripeUpcomingInvoice,
} from './utils/stripe'
import { syncStripeSubscription } from './utils/syncStripeSubscription'

export default authedProcedure
  .input(
    yup.object().shape({
      orgId: yup.string().required(),
    })
  )
  .query(async (opts): Promise<Subscription | null> => {
    const { orgId } = opts.input

    await guardOrg(orgId, Member_Role_Enum.Owner, opts.ctx)

    const orgSubscription = await getOrgSubscription(orgId)
    if (!orgSubscription?.stripeSubscriptionId) return null
    const { stripeCustomerId, stripeSubscriptionId, type } = orgSubscription

    const status = await getUpToDateStatus(orgSubscription)
    if (!status || !isSubscriptionActive(status)) return null

    const [billing, subscription, upcomingInvoice] = await Promise.all([
      getStripeCustomerWithPaymentMethod(stripeCustomerId),
      getStripeSubscription(stripeSubscriptionId),
      // Informative: its failure doesn't hide the subscription
      getStripeUpcomingInvoice(stripeSubscriptionId).catch((error) => {
        console.error('[Subscription] Failed to get upcoming invoice', error)
        captureError(error, { orgId })
        return null
      }),
    ])
    const card = billing?.paymentMethod?.card
    const sepaDebit = billing?.paymentMethod?.sepa_debit

    return {
      orgId,
      status,
      type,
      card: card
        ? {
            expMonth: card.exp_month,
            expYear: card.exp_year,
            last4: card.last4,
            brand: card.brand,
          }
        : null,
      sepaDebit: sepaDebit?.last4 ? { last4: sepaDebit.last4 } : null,
      upcomingInvoice: upcomingInvoice
        ? formatUpcomingInvoice(upcomingInvoice)
        : null,
      billingDetails: billing && {
        address: billing.customer.address,
        email: billing.customer.email,
        name: billing.customer.name,
      },
      expiresAt: subscription?.cancel_at
        ? dateFromSeconds(subscription.cancel_at)
        : null,
    }
  })

// A user back from their first payment gets their plan right away, even when
// the Stripe webhook is late or lost
async function getUpToDateStatus({
  status,
  stripeCustomerId,
  stripeSubscriptionId,
}: OrgSubscriptionFragment) {
  if (
    status !== Subscription_Payment_Status_Enum.Incomplete ||
    !stripeSubscriptionId
  ) {
    return status
  }
  const newStatus = await syncStripeSubscription(stripeSubscriptionId)
  if (isSubscriptionActive(newStatus)) {
    await ensureStripeDefaultPaymentMethod(stripeCustomerId)
  }
  return newStatus
}
