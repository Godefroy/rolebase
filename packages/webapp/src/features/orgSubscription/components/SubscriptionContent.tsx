import { VStack } from '@chakra-ui/react'
import React, { useEffect } from 'react'
import { track } from 'src/analytics'
import { useSubscriptionContext } from '../contexts/SubscriptionContext'
import OpenInvoiceAlert from './OpenInvoiceAlert'
import SubscriptionPlansFreeLayout from './SubscriptionPlansFreeLayout'
import SubscriptionPlansSubLayout from './SubscriptionPlansSubLayout'

export default function SubscriptionContent() {
  const { subscription, openInvoice } = useSubscriptionContext()

  // Entry point of the monetization funnel, sent once the plans are readable.
  useEffect(() => {
    track('subscription_viewed', {
      currentPlan: subscription?.type ?? 'free',
      hasOpenInvoice: !!openInvoice,
    })
  }, [])

  return (
    <VStack align="stretch" spacing="5">
      {openInvoice && <OpenInvoiceAlert invoice={openInvoice} />}

      {subscription ? (
        <SubscriptionPlansSubLayout subscription={subscription} />
      ) : (
        <SubscriptionPlansFreeLayout />
      )}
    </VStack>
  )
}
