import { Subscription_Plan_Type_Enum } from '@gql'
import { SubscriptionPlan } from '../plansTypes'
import useSubscriptionPlans from './useSubscriptionPlans'

export default function useSubscriptionPlan(
  type: Subscription_Plan_Type_Enum | null
): SubscriptionPlan {
  const plans = useSubscriptionPlans()
  return plans.find((plan) => plan.type === type) ?? plans[0]
}
