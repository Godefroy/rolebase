import { useOrgContext } from '@/org/contexts/OrgContext'
import {
  getSubscriptionSeats,
  isMemberUsingSeat,
  isSubscriptionActive,
} from '@rolebase/shared/model/subscription'

export default function useSubscriptionData() {
  const { subscription, orgData } = useOrgContext()
  const members = orgData?.members

  const isActive = isSubscriptionActive(subscription?.status)
  const usedSeats = members?.filter(isMemberUsingSeat).length ?? 0
  const subscriptionSeats = getSubscriptionSeats(subscription)
  const availableSeats = Math.max(subscriptionSeats - usedSeats, 0)

  return {
    subscription,
    isActive,
    subscriptionSeats,
    availableSeats,
  }
}
