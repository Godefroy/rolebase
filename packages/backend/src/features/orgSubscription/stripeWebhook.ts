import { FastifyInstance } from 'fastify'
import Stripe from 'stripe'
import settings from '../../settings'
import { captureError } from '../../utils/sentry'
import { getStripe, setStripeDefaultPaymentMethod } from './utils/stripe'
import { syncStripeSubscription } from './utils/syncStripeSubscription'

export default async (app: FastifyInstance) => {
  // Scope raw body parser to this route with register
  app.register(async (app) => {
    // The signature is computed on the raw body
    app.addContentTypeParser(
      'application/json',
      { parseAs: 'buffer' },
      (req, body, done) => done(null, body)
    )

    app.post('/orgSubscription/stripeWebhook', async (req, res) => {
      let event: Stripe.Event
      try {
        event = getStripe().webhooks.constructEvent(
          req.body as Buffer,
          req.headers['stripe-signature'] ?? '',
          settings.stripe.endpointSecret
        )
      } catch (error) {
        console.error('[Stripe webhook] Invalid event', error)
        return res.status(400).send('Invalid event')
      }

      // Answer once the event is handled: Stripe sends it again on failure
      try {
        await handleEvent(event)
      } catch (error) {
        console.error(`[Stripe webhook] Failed on ${event.type}`, error)
        captureError(error as Error, { type: event.type, eventId: event.id })
        return res.status(500).send('Internal Server Error')
      }
      return res.send('OK')
    })
  })
}

// https://docs.stripe.com/billing/subscriptions/webhooks
async function handleEvent(event: Stripe.Event): Promise<void> {
  switch (event.type) {
    case 'customer.subscription.created':
    case 'customer.subscription.updated':
    case 'customer.subscription.deleted':
      await syncStripeSubscription(event.data.object.id)
      return
    case 'payment_method.attached':
      return setStripeDefaultPaymentMethod(event.data.object)
  }
}
