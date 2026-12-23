import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getOrgSubscriptionAndActiveMembers } from './getOrgSubscriptionAndActiveMembers'
import { updateStripeSubscriptionQuantity } from './stripe'
import { syncSubscriptionSeats } from './syncSubscriptionSeats'

vi.mock('./getOrgSubscriptionAndActiveMembers', () => ({
  getOrgSubscriptionAndActiveMembers: vi.fn(),
}))
vi.mock('./stripe', () => ({ updateStripeSubscriptionQuantity: vi.fn() }))

function mock(status: string, activeMembers = 3) {
  vi.mocked(getOrgSubscriptionAndActiveMembers).mockResolvedValueOnce({
    subscription: { stripeSubscriptionId: 'sub', status } as any,
    activeMembers,
    invitedMembers: 0,
  })
}

describe('syncSubscriptionSeats', () => {
  beforeEach(() => vi.resetAllMocks())

  it.each(['active', 'trialing', 'past_due', 'unpaid'])(
    'bills the active members of a subscription %s',
    async (status) => {
      mock(status)
      await syncSubscriptionSeats('org')
      expect(updateStripeSubscriptionQuantity).toHaveBeenCalledWith('sub', 3)
    }
  )

  it.each(['canceled', 'incomplete', 'incomplete_expired'])(
    'leaves a subscription %s untouched',
    async (status) => {
      mock(status)
      await syncSubscriptionSeats('org')
      expect(updateStripeSubscriptionQuantity).not.toHaveBeenCalled()
    }
  )

  it('does not fail the change of members when Stripe fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    mock('active')
    vi.mocked(updateStripeSubscriptionQuantity).mockRejectedValueOnce(
      new Error('Stripe is down')
    )
    await expect(syncSubscriptionSeats('org')).resolves.toBeUndefined()
  })
})
