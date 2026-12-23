import { StackProps, Text, VStack } from '@chakra-ui/react'
import { Subscription_Payment_Status_Enum } from '@gql'
import { Subscription } from '@rolebase/shared/model/subscription'
import { capitalizeFirstLetter } from '@utils/capitalizeFirstLetter'
import { format } from 'date-fns'
import React from 'react'
import { useTranslation } from 'react-i18next'
import BillingDetailsSettingItem from './BillingDetailsSettingItem'
import BillingEmailSettingItem from './BillingEmailSettingItem'
import PaymentMethodSettingItem from './PaymentMethodSettingItem'
import SettingItem from './SettingItem'

interface Props extends StackProps {
  subscription: Subscription
}

export default function AccountSettingsList({
  subscription,
  ...stackProps
}: Props) {
  const { t } = useTranslation()
  const isPastDue =
    subscription.status === Subscription_Payment_Status_Enum.PastDue

  return (
    <VStack mt="3" w="100%" spacing="0" {...stackProps}>
      <BillingEmailSettingItem
        email={subscription.billingDetails?.email ?? ''}
      />
      <BillingDetailsSettingItem billingDetails={subscription.billingDetails} />
      <PaymentMethodSettingItem
        card={subscription.card}
        sepaDebit={subscription.sepaDebit}
      />
      <SettingItem
        displayName={t('SubscriptionTabs.accountTab.currentSubscription')}
        value={
          <>
            <Text>
              {capitalizeFirstLetter(subscription.type.toLocaleLowerCase())}
            </Text>
            <Text
              color={
                isPastDue
                  ? 'orange.500'
                  : subscription.expiresAt
                    ? 'red.500'
                    : 'green.500'
              }
              as="i"
              fontSize={14}
            >
              {isPastDue
                ? t('SubscriptionPlans.pastDue')
                : subscription.expiresAt
                  ? `${t('SubscriptionPlans.expiresAt')} ${format(
                      new Date(subscription.expiresAt),
                      'dd/MM/uuuu'
                    )}`
                  : t('SubscriptionPlans.active')}
            </Text>
          </>
        }
      />
    </VStack>
  )
}
