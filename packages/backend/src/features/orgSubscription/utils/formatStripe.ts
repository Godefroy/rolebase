import {
  Invoice,
  InvoiceStatus,
  PromotionCode,
  UpcomingInvoice,
} from '@rolebase/shared/model/subscription'
import Stripe from 'stripe'
import { dateFromSeconds } from './dateFromSeconds'
import { StripePromotionCode } from './stripe'

export function formatPromotionCode({
  code,
  restrictions,
  promotion: { coupon },
}: StripePromotionCode): PromotionCode {
  return {
    id: code,
    restrictions,
    duration: {
      type: coupon.duration,
      durationInMonth: coupon.duration_in_months,
    },
    name: coupon.name ?? '',
    amountOff: coupon.amount_off,
    percentOff: coupon.percent_off,
  }
}

export function formatInvoice(
  invoice: Stripe.Invoice,
  paymentProcessing: boolean
): Invoice {
  return {
    id: invoice.id,
    createdAt: dateFromSeconds(invoice.created),
    pdfUrl: invoice.invoice_pdf,
    hostedUrl: invoice.hosted_invoice_url,
    totalInCents: invoice.total,
    status: invoice.status as InvoiceStatus,
    paymentProcessing,
  }
}

export function formatUpcomingInvoice(
  invoice: Stripe.Invoice
): UpcomingInvoice {
  return {
    nextPayment: dateFromSeconds(
      invoice.next_payment_attempt ?? invoice.period_end
    ),
    totalInCents: invoice.total,
  }
}
