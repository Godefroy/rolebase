import Stripe from 'stripe'
import {
  OrgSubscriptionFragment,
  Subscription_Payment_Status_Enum,
  Subscription_Plan_Type_Enum,
} from '../gql'

export const SubscriptionLimits = {
  free: 5,
  [Subscription_Plan_Type_Enum.Startup]: Infinity,
  [Subscription_Plan_Type_Enum.Business]: Infinity,
} satisfies Record<Subscription_Plan_Type_Enum | 'free', number>

export type SubscriptionIntentResponse = {
  subscriptionId: string
  clientSecret: string
  isFreeOrTrial: boolean
  price: {
    quantity: number
    totalPerSeatInCents: number
  }
}

export enum InvoiceStatus {
  PAID = 'paid',
  DRAFT = 'draft',
  OPEN = 'open',
  UNCOLLECTIBLE = 'uncollectible',
  VOID = 'void',
}

export type UpcomingInvoice = {
  nextPayment: string
  totalInCents: number
}

export type Invoice = {
  id: string
  createdAt: string
  pdfUrl?: string | null | undefined
  // Stripe hosted page where the invoice can be paid
  hostedUrl?: string | null | undefined
  totalInCents: number
  status: InvoiceStatus
  // Payment sent and awaiting the bank: a SEPA debit takes several days,
  // during which the invoice stays open
  paymentProcessing: boolean
}

export type SubscriptionCard = {
  expMonth: number
  expYear: number
  brand: string
  last4: string
}

export type SubscriptionSepaDebit = {
  last4: string
}

export type CustomerBillingDetails = {
  name?: string | null | undefined
  email?: string | null | undefined
  address?: Stripe.Address | null | undefined
}

export type Subscription = {
  // Default payment method, either a card or a SEPA debit
  card: SubscriptionCard | null
  sepaDebit: SubscriptionSepaDebit | null
  upcomingInvoice: UpcomingInvoice | null
  expiresAt: string | null
  billingDetails: CustomerBillingDetails | null
  status: Subscription_Payment_Status_Enum
  orgId: string
  type: Subscription_Plan_Type_Enum
}

export type PromotionCode = {
  id: string
  restrictions: Stripe.PromotionCode.Restrictions
  duration: {
    type: Stripe.Coupon.Duration
    durationInMonth: number | null
  }
  name: string
  amountOff: number | null
  percentOff: number | null
}

// Amounts of the first invoice, computed by Stripe
export type PricePreview = {
  subTotalPerSeatInCents: number
  quantity: number
  // Before discount and tax
  subTotalInCents: number
  discountInCents: number
  // Due now, discount and tax included
  totalInCents: number
  promotionCode: PromotionCode | null
  tax: {
    percentage: number
    amount: number
  } | null
}

// Invoice the customer has to pay, blocking any plan change
export function findOpenInvoice(
  invoices: Invoice[] | undefined
): Invoice | undefined {
  return invoices?.find(
    (invoice) =>
      invoice.status === InvoiceStatus.OPEN && !invoice.paymentProcessing
  )
}

// The subscription gives access to its plan. A late payment keeps the access
// while Stripe retries it: Stripe then cancels the subscription or marks it as
// unpaid.
export function isSubscriptionActive(
  status: Subscription_Payment_Status_Enum | null | undefined
): boolean {
  return (
    status === Subscription_Payment_Status_Enum.Active ||
    status === Subscription_Payment_Status_Enum.Trialing ||
    status === Subscription_Payment_Status_Enum.PastDue
  )
}

// The subscription is over for good in Stripe: it can't be updated nor
// cancelled anymore
export function isSubscriptionEnded(
  status: Subscription_Payment_Status_Enum
): boolean {
  return (
    status === Subscription_Payment_Status_Enum.Canceled ||
    status === Subscription_Payment_Status_Enum.IncompleteExpired
  )
}

// A member takes a seat once linked to an account, or while their invitation is
// pending. An email without invitation date (imported member, or member unlinked
// at the end of a subscription) is not an invitation.
export function isMemberUsingSeat(member: {
  userId?: string | null
  inviteEmail?: string | null
  inviteDate?: string | null
}): boolean {
  return !!member.userId || isMemberInvited(member)
}

export function isMemberInvited(member: {
  userId?: string | null
  inviteEmail?: string | null
  inviteDate?: string | null
}): boolean {
  return !member.userId && !!member.inviteEmail && !!member.inviteDate
}

export function getSeatsBySubscriptionType(
  type?: Subscription_Plan_Type_Enum
): number {
  return (type && SubscriptionLimits[type]) || SubscriptionLimits.free
}

export function getSubscriptionSeats(
  subscription: OrgSubscriptionFragment | null | undefined
): number {
  return getSeatsBySubscriptionType(
    isSubscriptionActive(subscription?.status) ? subscription?.type : undefined
  )
}

export function checkSubscriptionSeats(
  subscription: OrgSubscriptionFragment | null | undefined,
  seats: number
): boolean {
  return getSubscriptionSeats(subscription) >= seats
}
