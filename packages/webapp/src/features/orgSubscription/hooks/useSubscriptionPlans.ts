import { Subscription_Plan_Type_Enum } from '@gql'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { SubscriptionPlan } from '../plansTypes'
import { formatPrice } from '../utils/formatPrice'

// Displayed before subscribing. The amounts to pay come from Stripe.
export const startupSeatPriceInCents = 500

// All plans, from the smallest to the biggest
export default function useSubscriptionPlans(): SubscriptionPlan[] {
  const {
    t,
    i18n: { language },
  } = useTranslation()

  return useMemo(
    () => [
      {
        type: null,
        title: t('SubscriptionPlans.free.title'),
        desc: t('SubscriptionPlans.free.desc'),
        price: formatPrice(0, language, 0),
        priceInfo: t('SubscriptionPlans.free.priceInfo'),
        features: [
          t('SubscriptionPlans.free.feature1'),
          t('SubscriptionPlans.free.feature2'),
          t('SubscriptionPlans.free.feature3'),
        ],
        color: 'blue',
      },
      {
        type: Subscription_Plan_Type_Enum.Startup,
        title: t('SubscriptionPlans.startup.title'),
        desc: t('SubscriptionPlans.startup.desc'),
        price: formatPrice(startupSeatPriceInCents, language, 0),
        priceInfo: t('SubscriptionPlans.startup.priceInfo'),
        features: [
          t('SubscriptionPlans.startup.feature1'),
          t('SubscriptionPlans.startup.feature2'),
          t('SubscriptionPlans.startup.feature3'),
          t('SubscriptionPlans.startup.feature4'),
        ],
        color: 'green',
      },
      {
        type: Subscription_Plan_Type_Enum.Business,
        title: t('SubscriptionPlans.business.title'),
        desc: t('SubscriptionPlans.business.desc'),
        price: t('SubscriptionPlans.business.price'),
        features: [
          t('SubscriptionPlans.business.feature1'),
          t('SubscriptionPlans.business.feature2'),
          t('SubscriptionPlans.business.feature3'),
          t('SubscriptionPlans.business.feature4'),
          t('SubscriptionPlans.business.feature5'),
        ],
        color: 'orange',
      },
    ],
    [t, language]
  )
}
