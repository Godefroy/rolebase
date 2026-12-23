import { TRPCError } from '@trpc/server'
import { gql } from '../../../gql'
import { adminRequest } from '../../../utils/adminRequest'

export async function getOrgSubscription(orgId: string) {
  const { org_subscription } = await adminRequest(GET_ORG_SUBSCRIPTION, {
    orgId,
  })
  return org_subscription[0]
}

// Stripe ids of a subscription that must exist
export async function getOrgStripeIds(orgId: string) {
  const subscription = await getOrgSubscription(orgId)
  if (!subscription?.stripeSubscriptionId) {
    throw new TRPCError({ code: 'NOT_FOUND' })
  }
  return {
    customerId: subscription.stripeCustomerId,
    subscriptionId: subscription.stripeSubscriptionId,
    status: subscription.status,
  }
}

const GET_ORG_SUBSCRIPTION = gql(`
  query getOrgSubscription($orgId: uuid!) {
    org_subscription(where: { orgId: { _eq: $orgId } }) {
      ...OrgSubscription
    }
  }
`)
