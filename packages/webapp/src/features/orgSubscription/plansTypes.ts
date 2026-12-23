import { Subscription_Plan_Type_Enum } from '@gql'

export interface SubscriptionPlan {
  // Null for the free plan
  type: Subscription_Plan_Type_Enum | null
  title: string
  desc: string
  price: string
  priceInfo?: string
  features: string[]
  color: string
}
