import { Title } from '@/common/atoms/Title'
import { Heading, VStack } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import BillingContent from '../components/BillingContent'
import SubscriptionLoader from '../components/SubscriptionLoader'
import SubscriptionProvider from '../contexts/SubscriptionProvider'

export default function BillingPage() {
  const { t } = useTranslation()

  return (
    <>
      <Title>{t('BillingPage.heading')}</Title>

      <VStack spacing={8} align="stretch" maxW="6xl">
        <Heading as="h1" size="lg">
          {t('BillingPage.heading')}
        </Heading>

        <SubscriptionProvider>
          <SubscriptionLoader>
            <BillingContent />
          </SubscriptionLoader>
        </SubscriptionProvider>
      </VStack>
    </>
  )
}
