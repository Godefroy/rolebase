import { useToast } from '@chakra-ui/react'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import { useSubscriptionContext } from '../contexts/SubscriptionContext'

// Stripe tells the backend about the new payment method on its own, usually
// just after the user is back on the page
const refetchDelay = 4000

// Reports the result of a payment method update, when Stripe sends the user
// back to the page
export function usePaymentMethodReturn() {
  const { t } = useTranslation()
  const toast = useToast()
  const { refetch } = useSubscriptionContext()
  const [searchParams, setSearchParams] = useSearchParams()

  useEffect(() => {
    if (!searchParams.has('setup_intent')) return
    const isFailed = searchParams.get('redirect_status') === 'failed'

    toast({
      title: t(
        isFailed
          ? 'SubscriptionTabs.accountTab.paymentMethodUpdateError'
          : 'SubscriptionTabs.accountTab.paymentMethodUpdated'
      ),
      status: isFailed ? 'error' : 'success',
      duration: 4000,
      isClosable: true,
    })
    if (!isFailed) window.setTimeout(refetch, refetchDelay)

    setSearchParams(
      (params) => {
        params.delete('setup_intent')
        params.delete('setup_intent_client_secret')
        params.delete('redirect_status')
        return params
      },
      { replace: true }
    )
  }, [])
}
