import { isSubscriptionEnded } from '@rolebase/shared/model/subscription'
import { Subscription_Payment_Status_Enum } from '../../../gql'
import { captureError } from '../../../utils/sentry'
import { getOrgSubscriptionAndActiveMembers } from './getOrgSubscriptionAndActiveMembers'
import { updateStripeSubscriptionQuantity } from './stripe'

// Bills the current number of active members. To call after any change of the
// members linked to an account.
// A Stripe failure is reported without failing the change of members, and the
// next call catches up since the quantity is absolute.
export async function syncSubscriptionSeats(orgId: string): Promise<void> {
  try {
    const { subscription, activeMembers } =
      await getOrgSubscriptionAndActiveMembers(orgId)

    if (
      !subscription?.stripeSubscriptionId ||
      isSubscriptionEnded(subscription.status) ||
      // Not paid yet: Stripe refuses to update it
      subscription.status === Subscription_Payment_Status_Enum.Incomplete ||
      activeMembers === 0
    ) {
      return
    }

    await updateStripeSubscriptionQuantity(
      subscription.stripeSubscriptionId,
      activeMembers
    )
  } catch (error) {
    console.error(`[Subscription] Failed to sync seats of org ${orgId}`, error)
    captureError(error as Error, { orgId })
  }
}
