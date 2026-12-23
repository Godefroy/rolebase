import { describe, expect, it } from 'vitest'
import { Subscription_Payment_Status_Enum as Status } from '../gql'
import {
  findOpenInvoice,
  Invoice,
  InvoiceStatus,
  isMemberUsingSeat,
  isSubscriptionActive,
} from './subscription'

describe('isSubscriptionActive', () => {
  it('keeps the access while a payment is late, not once unpaid', () => {
    expect(isSubscriptionActive(Status.PastDue)).toBe(true)
    expect(isSubscriptionActive(Status.Unpaid)).toBe(false)
    expect(isSubscriptionActive(Status.Incomplete)).toBe(false)
    expect(isSubscriptionActive(undefined)).toBe(false)
  })
})

describe('isMemberUsingSeat', () => {
  it('counts accounts and pending invitations only', () => {
    expect(isMemberUsingSeat({ userId: 'u' })).toBe(true)
    expect(
      isMemberUsingSeat({
        inviteEmail: 'a@skreo.net',
        inviteDate: '2026-01-01',
      })
    ).toBe(true)
    // Imported, or unlinked at the end of a subscription
    expect(isMemberUsingSeat({ inviteEmail: 'a@skreo.net' })).toBe(false)
  })
})

describe('findOpenInvoice', () => {
  it('skips an invoice whose payment is being processed', () => {
    const invoice: Invoice = {
      id: 'in',
      createdAt: '2026-01-01',
      totalInCents: 500,
      status: InvoiceStatus.OPEN,
      paymentProcessing: true,
    }
    expect(findOpenInvoice([invoice])).toBeUndefined()
    const toPay = { ...invoice, paymentProcessing: false }
    expect(findOpenInvoice([invoice, toPay])).toBe(toPay)
  })
})
