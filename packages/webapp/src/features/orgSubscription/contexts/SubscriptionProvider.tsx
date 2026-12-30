import useCurrentMember from '@/member/hooks/useCurrentMember'
import { useOrgContext } from '@/org/contexts/OrgContext'
import { useToast } from '@chakra-ui/react'
import { Subscription_Payment_Status_Enum } from '@gql'
import {
  findOpenInvoice,
  Invoice,
  isSubscriptionActive,
  Subscription,
} from '@rolebase/shared/model/subscription'
import React, {
  ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { useTranslation } from 'react-i18next'
import { track } from 'src/analytics'
import { trpc } from 'src/trpc'
import { SubscriptionContext } from './SubscriptionContext'

// Stripe prices are all set in euros in the dashboard; Umami's revenue report
// needs an explicit currency alongside the amount.
const CURRENCY = 'EUR'

interface Props {
  children: ReactNode
}

interface SubscriptionData {
  orgId: string
  subscription: Subscription | null
  invoices: Invoice[]
}

export default function SubscriptionProvider({ children }: Props) {
  const { t } = useTranslation()
  const { orgId, orgData, subscription: orgSubscription } = useOrgContext()
  const currentMemberId = useCurrentMember()?.id
  const toast = useToast()
  const [data, setData] = useState<SubscriptionData>()
  const [error, setError] = useState(false)
  const lastFetch = useRef(0)

  // Data of another org is never displayed
  const orgFetched = !!data && data.orgId === orgId
  const orgFetchedRef = useRef(orgFetched)
  orgFetchedRef.current = orgFetched

  const refetch = useCallback(async () => {
    if (!orgId) return
    const fetchId = ++lastFetch.current
    setError(false)
    try {
      const [subscription, invoices] = await Promise.all([
        trpc.orgSubscription.getSubscription.query({ orgId }),
        trpc.orgSubscription.getSubscriptionInvoices.query({ orgId }),
      ])
      // Only the last fetch counts
      if (fetchId !== lastFetch.current) return
      setData({ orgId, subscription, invoices })
    } catch {
      if (fetchId !== lastFetch.current) return
      if (!orgFetchedRef.current) {
        setError(true)
        return
      }
      toast({
        title: t('common.errorRetry'),
        description: t('common.errorContact'),
        duration: 10000,
        isClosable: true,
        status: 'error',
      })
    }
  }, [orgId, t])

  // The org data is live: Stripe confirms a payment to the backend a few
  // seconds after the user comes back, which changes the stored status.
  // Depends on ids, as objects are new on every org data update.
  useEffect(() => {
    if (!currentMemberId) return
    refetch()
  }, [
    refetch,
    currentMemberId,
    orgSubscription?.stripeSubscriptionId,
    orgSubscription?.status,
    orgSubscription?.type,
  ])

  const subscription = orgFetched ? data.subscription : null
  const invoices = orgFetched ? data.invoices : []
  const loading = !orgFetched && !error

  // Conversion to a paying plan, caught on the status transition rather than
  // on the Stripe return: it covers the free path and a payment confirmed in
  // another tab. The first observation only records the baseline, so an
  // already-paying org never fires it.
  const wasActive = useRef<boolean | undefined>(undefined)
  useEffect(() => {
    if (!orgFetched) {
      wasActive.current = undefined
      return
    }
    const isActive = isSubscriptionActive(subscription?.status)
    const previous = wasActive.current
    wasActive.current = isActive
    if (previous !== false || !isActive) return

    track('subscription_activated', {
      plan: subscription?.type,
      status: subscription?.status,
      revenue: (subscription?.upcomingInvoice?.totalInCents ?? 0) / 100,
      currency: CURRENCY,
      seats: orgData?.members.filter((member) => !!member.userId).length,
    })
  }, [orgFetched, subscription?.status])

  // The invoice of an unfinished first payment doesn't block anything: it is
  // replaced when the user subscribes again
  const isIncomplete =
    orgSubscription?.status === Subscription_Payment_Status_Enum.Incomplete

  const value = useMemo(
    () => ({
      subscription,
      invoices,
      openInvoice: isIncomplete ? undefined : findOpenInvoice(invoices),
      loading,
      error,
      refetch,
    }),
    [data, orgFetched, isIncomplete, loading, error, refetch]
  )

  return (
    <SubscriptionContext.Provider value={value}>
      {children}
    </SubscriptionContext.Provider>
  )
}
