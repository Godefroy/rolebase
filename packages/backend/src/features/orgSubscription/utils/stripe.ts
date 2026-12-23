import { isSubscriptionEnded } from '@rolebase/shared/model/subscription'
import { TRPCError } from '@trpc/server'
import Stripe from 'stripe'
import { Subscription_Payment_Status_Enum } from '../../../gql'
import settings from '../../../settings'

const acceptedPaymentMethods = ['card', 'sepa_debit'] as const

let client: Stripe | undefined

// Created on first use: without a key the constructor throws, which would
// prevent a self-hosted backend without Stripe from starting
export function getStripe(): Stripe {
  if (!settings.stripe.privateKey) {
    throw new TRPCError({
      code: 'PRECONDITION_FAILED',
      message: 'Stripe is not configured',
    })
  }
  client ??= new Stripe(settings.stripe.privateKey, {
    // Must match the API version of the webhook endpoint in the Stripe dashboard
    apiVersion: '2026-12-16.endive',
  })
  return client
}

// Promotion code with its coupon expanded
export type StripePromotionCode = Stripe.PromotionCode & {
  promotion: { coupon: Stripe.Coupon }
}

function isResourceMissing(error: unknown): boolean {
  return (
    error instanceof Stripe.errors.StripeError &&
    error.code === 'resource_missing'
  )
}

// Customers

export async function createStripeCustomer(
  params: Stripe.CustomerCreateParams
): Promise<Stripe.Customer> {
  return getStripe().customers.create(params)
}

export async function updateStripeCustomer(
  customerId: string,
  params: Stripe.CustomerUpdateParams
): Promise<void> {
  await getStripe().customers.update(customerId, params)
}

export async function getStripeCustomerWithPaymentMethod(customerId: string) {
  const customer = await getStripe().customers.retrieve(customerId, {
    expand: ['invoice_settings.default_payment_method'],
  })
  if (customer.deleted) return null

  return {
    customer,
    paymentMethod: customer.invoice_settings
      .default_payment_method as Stripe.PaymentMethod | null,
  }
}

export async function setStripeDefaultPaymentMethod(
  paymentMethod: Stripe.PaymentMethod
): Promise<void> {
  const { customer } = paymentMethod
  if (!customer) return
  await updateStripeCustomer(
    typeof customer === 'string' ? customer : customer.id,
    { invoice_settings: { default_payment_method: paymentMethod.id } }
  )
}

// Renewals are charged on the default payment method
export async function ensureStripeDefaultPaymentMethod(
  customerId: string
): Promise<void> {
  const billing = await getStripeCustomerWithPaymentMethod(customerId)
  if (!billing || billing.paymentMethod) return
  // Most recent first
  const { data } = await getStripe().customers.listPaymentMethods(customerId, {
    limit: 1,
  })
  if (data[0]) await setStripeDefaultPaymentMethod(data[0])
}

export async function createStripeSetupIntent(
  customerId: string
): Promise<Stripe.SetupIntent> {
  return getStripe().setupIntents.create({
    customer: customerId,
    allowed_payment_method_types: [...acceptedPaymentMethods],
  })
}

// Subscriptions

export async function getStripeSubscription(
  subscriptionId: string
): Promise<Stripe.Subscription | null> {
  try {
    return await getStripe().subscriptions.retrieve(subscriptionId)
  } catch (error) {
    if (isResourceMissing(error)) return null
    throw error
  }
}

// The first invoice awaits its payment, through the PaymentIntent whose secret
// is expanded. Calls with the same idempotency key create one subscription.
export async function createStripeSubscription(
  params: {
    orgId: string
    customerId: string
    priceId: string
    quantity: number
    promotionCodeId?: string
  },
  idempotencyKey: string
) {
  const subscription = await getStripe().subscriptions.create(
    {
      customer: params.customerId,
      items: [{ price: params.priceId, quantity: params.quantity }],
      metadata: { orgId: params.orgId },
      discounts: params.promotionCodeId
        ? [{ promotion_code: params.promotionCodeId }]
        : undefined,
      automatic_tax: { enabled: true },
      payment_behavior: 'default_incomplete',
      expand: ['latest_invoice.confirmation_secret'],
      payment_settings: {
        payment_method_types: [...acceptedPaymentMethods],
      },
    },
    { idempotencyKey }
  )
  const invoice = subscription.latest_invoice as Stripe.Invoice | null

  return {
    subscription,
    clientSecret: invoice?.confirmation_secret?.client_secret ?? null,
  }
}

// Switches the plan of a running subscription. The prorated difference is
// charged right away: a refused payment leaves the plan unchanged.
export async function changeStripeSubscriptionPlan(
  subscription: Stripe.Subscription,
  priceId: string,
  quantity: number,
  promotionCodeId?: string
): Promise<Stripe.Subscription> {
  try {
    return await getStripe().subscriptions.update(subscription.id, {
      items: [{ id: subscription.items.data[0].id, price: priceId, quantity }],
      discounts: promotionCodeId
        ? [{ promotion_code: promotionCodeId }]
        : undefined,
      cancel_at_period_end: false,
      proration_behavior: 'always_invoice',
      payment_behavior: 'error_if_incomplete',
    })
  } catch (error) {
    if (
      error instanceof Stripe.errors.StripeError &&
      error.statusCode === 402
    ) {
      throw new TRPCError({ code: 'PAYMENT_REQUIRED', message: error.message })
    }
    throw error
  }
}

// A cancellation already scheduled doesn't prevent the update: seats are billed
// until the end of the period
export async function updateStripeSubscriptionQuantity(
  subscriptionId: string,
  quantity: number
): Promise<void> {
  const subscription = await getStripeSubscription(subscriptionId)
  const item = subscription?.items.data[0]
  if (!item || item.quantity === quantity) return

  await getStripe().subscriptions.update(subscriptionId, {
    items: [{ id: item.id, quantity }],
  })
}

export async function cancelStripeSubscriptionAtPeriodEnd(
  subscriptionId: string
): Promise<Stripe.Subscription> {
  return getStripe().subscriptions.update(subscriptionId, {
    cancel_at_period_end: true,
  })
}

export async function resumeStripeSubscription(
  subscription: Stripe.Subscription
): Promise<void> {
  if (!subscription.cancel_at) return
  await getStripe().subscriptions.update(
    subscription.id,
    subscription.cancel_at_period_end
      ? { cancel_at_period_end: false }
      : // End date chosen in the Stripe dashboard
        { cancel_at: '' }
  )
}

// Does nothing on a subscription already over
export async function cancelStripeSubscriptionNow(
  subscriptionId: string
): Promise<void> {
  const subscription = await getStripeSubscription(subscriptionId)
  if (
    !subscription ||
    isSubscriptionEnded(subscription.status as Subscription_Payment_Status_Enum)
  ) {
    return
  }
  await getStripe().subscriptions.cancel(subscriptionId)
}

// Drops a subscription whose first payment was never made, with its invoice,
// so that the customer can start over
export async function discardIncompleteStripeSubscription(
  subscription: Stripe.Subscription
): Promise<void> {
  const { latest_invoice } = subscription
  const invoiceId =
    typeof latest_invoice === 'string' ? latest_invoice : latest_invoice?.id

  if (invoiceId && (await isStripeInvoicePaymentProcessing(invoiceId))) {
    throw new TRPCError({
      code: 'CONFLICT',
      message: 'A payment is being processed',
    })
  }

  await cancelStripeSubscriptionNow(subscription.id)

  if (!invoiceId) return
  const invoice = await getStripe().invoices.retrieve(invoiceId)
  if (invoice.status === 'open') {
    await getStripe().invoices.voidInvoice(invoiceId)
  }
}

// Invoices

export async function getStripeCustomerInvoices(
  customerId: string
): Promise<Stripe.Invoice[]> {
  return getStripe()
    .invoices.list({ customer: customerId, limit: 100 })
    .autoPagingToArray({ limit: 1000 })
}

export async function hasStripeOpenInvoice(
  customerId: string
): Promise<boolean> {
  const invoices = await getStripe().invoices.list({
    customer: customerId,
    status: 'open',
    limit: 1,
  })
  return invoices.data.length > 0
}

export async function isStripeInvoicePaymentProcessing(
  invoiceId: string
): Promise<boolean> {
  const payments = await getStripe().invoicePayments.list({
    invoice: invoiceId,
    expand: ['data.payment.payment_intent'],
  })
  return payments.data.some(({ payment }) => {
    const intent = payment.payment_intent
    return typeof intent === 'object' && intent.status === 'processing'
  })
}

export async function getStripeUpcomingInvoice(
  subscriptionId: string
): Promise<Stripe.Invoice | null> {
  try {
    return await getStripe().invoices.createPreview({
      subscription: subscriptionId,
    })
  } catch (error) {
    if (
      error instanceof Stripe.errors.StripeError &&
      error.code === 'invoice_upcoming_none'
    ) {
      return null
    }
    throw error
  }
}

// Prices

// First invoice of a new subscription
export async function previewStripeSubscription(params: {
  priceId: string
  quantity: number
  address: Stripe.AddressParam
  promotionCodeId?: string
}): Promise<{ invoice: Stripe.Invoice; taxRate: Stripe.TaxRate | null }> {
  const invoice = await getStripe().invoices.createPreview({
    customer_details: { address: params.address },
    subscription_details: {
      items: [{ price: params.priceId, quantity: params.quantity }],
    },
    discounts: params.promotionCodeId
      ? [{ promotion_code: params.promotionCodeId }]
      : undefined,
    automatic_tax: { enabled: true },
  })

  // Tax rates are not expandable on total_taxes
  const taxRateId = invoice.total_taxes?.[0]?.tax_rate_details?.tax_rate
  const taxRate = taxRateId
    ? await getStripe().taxRates.retrieve(taxRateId)
    : null

  return { invoice, taxRate }
}

export async function getStripePromotionCode(
  code: string
): Promise<StripePromotionCode> {
  const { data } = await getStripe().promotionCodes.list({
    active: true,
    code,
    expand: ['data.promotion.coupon'],
  })
  if (!data[0]) {
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: 'Promo code does not exists',
    })
  }
  return data[0] as StripePromotionCode
}
