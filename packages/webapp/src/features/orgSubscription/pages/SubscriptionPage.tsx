import { Title } from '@/common/atoms/Title'
import { stripePromise } from '@/orgSubscription/api/stripe'
import { Heading, VStack } from '@chakra-ui/react'
import { Elements } from '@stripe/react-stripe-js'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import SubscriptionContent from '../components/SubscriptionContent'
import SubscriptionLoader from '../components/SubscriptionLoader'
import SubscriptionProvider from '../contexts/SubscriptionProvider'
import SubscriptionConfirmationModal from '../modals/SubscriptionConfirmationModal'

export default function SubscriptionPage() {
  const { t } = useTranslation()
  const [searchParams, setSearchParams] = useSearchParams()
  const clientSecret = searchParams.get('payment_intent_client_secret')

  // Without the parameters, reloading the page doesn't open the modal again
  const handleConfirmationClose = () =>
    setSearchParams(
      (params) => {
        params.delete('payment_intent')
        params.delete('payment_intent_client_secret')
        params.delete('redirect_status')
        return params
      },
      { replace: true }
    )

  return (
    <>
      <Title>{t('SubscriptionPage.heading')}</Title>

      <VStack spacing={8} align="stretch" maxW="6xl">
        <Heading as="h1" size="lg">
          {t('SubscriptionPage.heading')}
        </Heading>

        <SubscriptionProvider>
          <SubscriptionLoader>
            <SubscriptionContent />
          </SubscriptionLoader>
        </SubscriptionProvider>

        {clientSecret && (
          <Elements stripe={stripePromise}>
            <SubscriptionConfirmationModal
              isOpen
              onClose={handleConfirmationClose}
              clientSecret={clientSecret}
            />
          </Elements>
        )}
      </VStack>
    </>
  )
}
