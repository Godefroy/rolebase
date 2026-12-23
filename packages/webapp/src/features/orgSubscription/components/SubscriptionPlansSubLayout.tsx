import { Divider, Flex, SimpleGrid } from '@chakra-ui/react'
import { Subscription_Plan_Type_Enum } from '@gql'
import { Subscription } from '@rolebase/shared/model/subscription'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { useSubscriptionPlanData } from '../hooks/useSubscriptionPlanData'
import CancelSubscriptionButton from './CancelSubscriptionButton'
import ContactPlanButton from './ContactPlanButton'
import SubscribeButton from './SubscribeButton'
import SubscriptionCanceledCard from './SubscriptionCanceledCard'
import SubscriptionPlanCard from './SubscriptionPlanCard'
import SubscriptionPlanSubCard from './SubscriptionPlanSubCard'

interface Props {
  subscription: Subscription
}

export default function SubscriptionPlansSubLayout({ subscription }: Props) {
  const { t } = useTranslation()
  const plans = useSubscriptionPlanData()
  const isBusiness = subscription.type === Subscription_Plan_Type_Enum.Business

  return (
    <Flex w="100%" gap="5" alignItems="center" flexDir="column">
      <Flex w="100%" gap="5" flexWrap="wrap" alignItems="stretch">
        <SubscriptionPlanSubCard
          flex="1"
          minW="320px"
          plan={isBusiness ? plans.business : plans.startup}
        />
        {subscription.expiresAt && (
          <SubscriptionCanceledCard
            minW="280px"
            subscriptionEndDate={subscription.expiresAt}
          />
        )}
      </Flex>

      <Divider />

      <SimpleGrid w="100%" minChildWidth="280px" spacing="5">
        <SubscriptionPlanCard
          plan={plans.free}
          footer={
            <Flex justifyContent="end">
              <CancelSubscriptionButton isCanceled={!!subscription.expiresAt} />
            </Flex>
          }
        />
        {isBusiness ? (
          <SubscriptionPlanCard
            plan={plans.startup}
            footer={
              <SubscribeButton
                planType={Subscription_Plan_Type_Enum.Startup}
                alignSelf="end"
                variant="outline"
              >
                {t('SubscriptionPlans.selectPlan')}
              </SubscribeButton>
            }
          />
        ) : (
          <SubscriptionPlanCard
            plan={plans.business}
            footer={<ContactPlanButton alignSelf="end" variant="outline" />}
          />
        )}
      </SimpleGrid>
    </Flex>
  )
}
