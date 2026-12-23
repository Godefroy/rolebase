import { SubscriptionLimits } from '@rolebase/shared/model/subscription'
import { gql, Subscription_Payment_Status_Enum } from '../../../gql'
import { adminRequest } from '../../../utils/adminRequest'
import { getMembersOverSeatLimit } from './getMembersOverSeatLimit'
import { getStripeSubscription } from './stripe'

// Stores the status of a Stripe subscription, and brings the org back to the
// seats of the free plan when it ends.
// The status is read from Stripe instead of the webhook event, since events may
// arrive late or in the wrong order. Safe to replay.
export async function syncStripeSubscription(
  stripeSubscriptionId: string
): Promise<Subscription_Payment_Status_Enum | undefined> {
  const { org_subscription } = await adminRequest(GET_SUBSCRIPTION, {
    stripeSubscriptionId,
  })
  const orgSubscription = org_subscription[0]
  // Deleted org, or subscription since replaced by another one
  if (!orgSubscription) return

  const subscription = await getStripeSubscription(stripeSubscriptionId)
  const status = subscription
    ? (subscription.status as Subscription_Payment_Status_Enum)
    : Subscription_Payment_Status_Enum.Canceled

  // An org whose first payment was never made is already on the free plan
  const wasPaid =
    orgSubscription.status !== Subscription_Payment_Status_Enum.Incomplete &&
    orgSubscription.status !==
      Subscription_Payment_Status_Enum.IncompleteExpired

  // Before storing the status, so that a failure is replayed
  if (status === Subscription_Payment_Status_Enum.Canceled && wasPaid) {
    const ids = getMembersOverSeatLimit(
      orgSubscription.org.members,
      SubscriptionLimits.free
    )
    if (ids.length > 0) {
      await adminRequest(UNLINK_MEMBERS_OVER_LIMIT, { ids })
    }
  }

  // Not deleting the row, as it gives access to past invoices
  await adminRequest(UPDATE_STATUS, { stripeSubscriptionId, status })
  return status
}

const GET_SUBSCRIPTION = gql(`
  query getSubscriptionByStripeId($stripeSubscriptionId: String!) {
    org_subscription(
      where: { stripeSubscriptionId: { _eq: $stripeSubscriptionId } }
    ) {
      id
      status
      org {
        id
        members(
          where: { archivedAt: { _is_null: true }, userId: { _is_null: false } }
        ) {
          id
          role
          createdAt
        }
      }
    }
  }
`)

const UNLINK_MEMBERS_OVER_LIMIT = gql(`
  mutation unlinkMembersOverSeatLimit($ids: [uuid!]!) {
    update_member(
      where: { id: { _in: $ids } }
      _set: { userId: null, inviteDate: null }
    ) {
      affected_rows
    }
  }
`)

const UPDATE_STATUS = gql(`
  mutation updateSubscriptionStatus(
    $stripeSubscriptionId: String!
    $status: subscription_payment_status_enum!
  ) {
    update_org_subscription(
      where: { stripeSubscriptionId: { _eq: $stripeSubscriptionId } }
      _set: { status: $status }
    ) {
      affected_rows
    }
  }
`)
