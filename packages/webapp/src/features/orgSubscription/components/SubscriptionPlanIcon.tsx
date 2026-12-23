import { Center, CenterProps, Icon } from '@chakra-ui/react'
import { Subscription_Plan_Type_Enum } from '@gql'
import React from 'react'
import {
  SubscriptionPlanBusiness,
  SubscriptionPlanFree,
  SubscriptionPlanStartup,
} from 'src/icons'
import { SubscriptionPlan } from '../plansTypes'

interface Props extends CenterProps {
  plan: SubscriptionPlan
}

const icons = {
  [Subscription_Plan_Type_Enum.Startup]: SubscriptionPlanStartup,
  [Subscription_Plan_Type_Enum.Business]: SubscriptionPlanBusiness,
}

export default function SubscriptionPlanIcon({ plan, ...centerProps }: Props) {
  return (
    <Center
      boxSize={10}
      flexShrink={0}
      borderRadius="lg"
      bg={`${plan.color}.100`}
      color={`${plan.color}.700`}
      _dark={{ bg: `${plan.color}.800`, color: `${plan.color}.100` }}
      {...centerProps}
    >
      <Icon
        as={plan.type ? icons[plan.type] : SubscriptionPlanFree}
        boxSize={5}
      />
    </Center>
  )
}
