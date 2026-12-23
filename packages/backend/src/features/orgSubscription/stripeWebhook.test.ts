import fastify from 'fastify'
import Stripe from 'stripe'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import stripeWebhook from './stripeWebhook'
import { syncStripeSubscription } from './utils/syncStripeSubscription'

const secret = 'whsec_test'

vi.mock('../../settings', () => ({
  default: {
    stripe: { privateKey: 'sk_test_x', endpointSecret: 'whsec_test' },
    sentry: { enabled: false },
  },
}))
vi.mock('./utils/syncStripeSubscription', () => ({
  syncStripeSubscription: vi.fn(),
}))

async function post(signingSecret = secret) {
  const app = fastify()
  app.register(stripeWebhook)
  const payload = JSON.stringify({
    id: 'evt',
    object: 'event',
    type: 'customer.subscription.updated',
    data: { object: { id: 'sub' } },
  })
  return app.inject({
    method: 'POST',
    url: '/orgSubscription/stripeWebhook',
    headers: {
      'content-type': 'application/json',
      'stripe-signature': new Stripe(
        'sk_test_x'
      ).webhooks.generateTestHeaderString({ payload, secret: signingSecret }),
    },
    payload,
  })
}

describe('stripeWebhook', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
  })

  it('handles a signed event', async () => {
    expect((await post()).statusCode).toBe(200)
    expect(syncStripeSubscription).toHaveBeenCalledWith('sub')
  })

  it('refuses an event signed with another secret', async () => {
    expect((await post('whsec_other')).statusCode).toBe(400)
    expect(syncStripeSubscription).not.toHaveBeenCalled()
  })

  it('answers an error when the handling fails, so that Stripe retries', async () => {
    vi.mocked(syncStripeSubscription).mockRejectedValueOnce(new Error('down'))
    expect((await post()).statusCode).toBe(500)
  })
})
