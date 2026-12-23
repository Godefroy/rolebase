import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Member_Role_Enum } from '../../../gql'
import { adminRequest } from '../../../utils/adminRequest'
import { getStripeSubscription } from './stripe'
import { syncStripeSubscription } from './syncStripeSubscription'

vi.mock('../../../utils/adminRequest', () => ({ adminRequest: vi.fn() }))
vi.mock('./stripe', () => ({ getStripeSubscription: vi.fn() }))

const members = Array.from({ length: 7 }, (_, i) => ({
  id: `m${i}`,
  role: Member_Role_Enum.Member,
  createdAt: `202${i}-01-01`,
}))

function mock(storedStatus: string | null, stripeStatus: string | null) {
  vi.mocked(adminRequest).mockResolvedValueOnce({
    org_subscription: storedStatus
      ? [{ id: 's', status: storedStatus, org: { id: 'o', members } }]
      : [],
  })
  vi.mocked(getStripeSubscription).mockResolvedValueOnce(
    stripeStatus ? ({ status: stripeStatus } as any) : null
  )
}

// Variables of the mutations, after the initial query
const mutations = () =>
  vi
    .mocked(adminRequest)
    .mock.calls.slice(1)
    .map((call) => call[1])

describe('syncStripeSubscription', () => {
  beforeEach(() => vi.resetAllMocks())

  it('ignores a subscription replaced by another one', async () => {
    mock(null, 'canceled')
    await syncStripeSubscription('sub')
    expect(getStripeSubscription).not.toHaveBeenCalled()
    expect(mutations()).toEqual([])
  })

  it('stores the status read from Stripe', async () => {
    mock('incomplete', 'active')
    expect(await syncStripeSubscription('sub')).toBe('active')
    expect(mutations()).toEqual([
      { stripeSubscriptionId: 'sub', status: 'active' },
    ])
  })

  it('unlinks the members over the free seats before storing the end', async () => {
    mock('active', 'canceled')
    await syncStripeSubscription('sub')
    expect(mutations()).toEqual([
      { ids: ['m5', 'm6'] },
      { stripeSubscriptionId: 'sub', status: 'canceled' },
    ])
  })

  it('keeps the members when the first payment was never made', async () => {
    mock('incomplete', 'canceled')
    await syncStripeSubscription('sub')
    expect(mutations()).toEqual([
      { stripeSubscriptionId: 'sub', status: 'canceled' },
    ])
  })

  it('keeps the members while a payment is late', async () => {
    mock('active', 'past_due')
    await syncStripeSubscription('sub')
    expect(mutations()).toEqual([
      { stripeSubscriptionId: 'sub', status: 'past_due' },
    ])
  })
})
