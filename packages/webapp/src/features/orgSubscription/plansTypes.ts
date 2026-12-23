import { Subscription_Plan_Type_Enum } from '@gql'

export type SubscriptionPlan = {
  type: Subscription_Plan_Type_Enum | null
  title: string
  desc: string
  features: string[]
  color: string
}

export type SubscriptionPlanData = {
  free: SubscriptionPlan
  startup: SubscriptionPlan
  business: SubscriptionPlan
}
