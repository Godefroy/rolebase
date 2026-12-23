import { SimpleGrid } from '@chakra-ui/react'
import { Subscription_Plan_Type_Enum } from '@gql'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { useSubscriptionPlanData } from '../hooks/useSubscriptionPlanData'
import ContactPlanButton from './ContactPlanButton'
import SubscribeButton from './SubscribeButton'
import SubscriptionFreePlanCardFooter from './SubscriptionFreePlanCardFooter'
import SubscriptionPlanCard from './SubscriptionPlanCard'

export default function SubscriptionPlansFreeLayout() {
  const { t } = useTranslation()
  const plans = useSubscriptionPlanData()

  return (
    <SimpleGrid w="100%" minChildWidth="280px" spacing="5">
      <SubscriptionPlanCard
        plan={plans.free}
        isCurrent
        footer={<SubscriptionFreePlanCardFooter />}
      />
      <SubscriptionPlanCard
        plan={plans.startup}
        footer={
          <SubscribeButton
            planType={Subscription_Plan_Type_Enum.Startup}
            alignSelf="end"
            colorScheme="green"
          >
            {t('SubscriptionPlans.upgradePlan')}
          </SubscribeButton>
        }
      />
      <SubscriptionPlanCard
        plan={plans.business}
        footer={<ContactPlanButton alignSelf="end" />}
      />
    </SimpleGrid>
  )
}
