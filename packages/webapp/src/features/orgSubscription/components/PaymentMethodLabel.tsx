import { HStack, Text } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { useSubscriptionContext } from '../contexts/SubscriptionContext'
import CreditCardIcon from './CreditCardIcon'

export default function PaymentMethodLabel() {
  const { t } = useTranslation()
  const { subscription } = useSubscriptionContext()
  const { card, sepaDebit } = subscription ?? {}

  if (card) {
    return (
      <HStack flexWrap="wrap" spacing={2}>
        <CreditCardIcon name={card.brand} size={24} />
        <Text>•••• {card.last4}</Text>
        <Text fontSize="sm" color="gray.500">
          {t('SubscriptionPlans.cardExpiry', {
            date: `${card.expMonth.toString().padStart(2, '0')}/${card.expYear}`,
          })}
        </Text>
      </HStack>
    )
  }
  if (sepaDebit) {
    return (
      <Text>
        {t('SubscriptionPlans.sepaDebit')} •••• {sepaDebit.last4}
      </Text>
    )
  }
  return <Text color="gray.500">{t('common.none')}</Text>
}
