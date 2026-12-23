import { Invoice, Subscription } from '@rolebase/shared/model/subscription'
import { createContext, useContext } from 'react'

export interface SubscriptionContextValue {
  subscription: Subscription | null
  invoices: Invoice[]
  // Invoice to pay, blocking any plan change
  openInvoice: Invoice | undefined
  // True until the first fetch resolves. Refetches keep the data displayed,
  // otherwise unmounting the content would close the payment modal.
  loading: boolean
  // The first fetch failed: nothing is known about the subscription
  error: boolean
  refetch(): Promise<void>
}

export const SubscriptionContext = createContext<SubscriptionContextValue>({
  subscription: null,
  invoices: [],
  openInvoice: undefined,
  loading: true,
  error: false,
  refetch: async () => undefined,
})

export function useSubscriptionContext(): SubscriptionContextValue {
  return useContext(SubscriptionContext)
}
