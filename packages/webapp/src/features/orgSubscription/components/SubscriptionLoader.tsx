import {
  Alert,
  AlertDescription,
  AlertIcon,
  Button,
  HStack,
  Spinner,
} from '@chakra-ui/react'
import React, { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useSubscriptionContext } from '../contexts/SubscriptionContext'

interface Props {
  children: ReactNode
}

// Displays the content once the subscription is known. After a failure, showing
// the free plan would invite a paying org to subscribe again.
export default function SubscriptionLoader({ children }: Props) {
  const { t } = useTranslation()
  const { loading, error, refetch } = useSubscriptionContext()

  if (loading) {
    return (
      <HStack w="100%" justifyContent="center" pt="12">
        <Spinner size="xl" />
      </HStack>
    )
  }

  if (error) {
    return (
      <Alert status="error" borderRadius="md">
        <AlertIcon />
        <AlertDescription flex="1">{t('common.errorRetry')}</AlertDescription>
        <Button onClick={refetch}>{t('SubscriptionPlans.retry')}</Button>
      </Alert>
    )
  }

  return <>{children}</>
}
