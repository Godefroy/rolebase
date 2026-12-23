import { VStack } from '@chakra-ui/react'
import React, { useEffect } from 'react'
import { track } from 'src/analytics'
import { useSubscriptionContext } from '../contexts/SubscriptionContext'
import CurrentPlanCard from './CurrentPlanCard'
import OpenInvoiceAlert from './OpenInvoiceAlert'
import PlansSection from './PlansSection'
import SubscriptionEndingAlert from './SubscriptionEndingAlert'
import SubscriptionFaq from './SubscriptionFaq'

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
    <VStack align="stretch" spacing={10}>
      {(openInvoice || subscription?.expiresAt) && (
        <VStack align="stretch" spacing={3}>
          {openInvoice && <OpenInvoiceAlert invoice={openInvoice} />}
          <SubscriptionEndingAlert />
        </VStack>
      )}
      <CurrentPlanCard />
      <PlansSection />
      <SubscriptionFaq />
    </VStack>
  )
}
