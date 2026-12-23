import { useOrgContext } from '@/org/contexts/OrgContext'
import { usePathInOrg } from '@/org/hooks/usePathInOrg'
import { stripePromise } from '@/orgSubscription/api/stripe'
import { ChevronLeftIcon } from '@chakra-ui/icons'
import {
  Button,
  Flex,
  Spacer,
  Stepper,
  useSteps,
  useToast,
} from '@chakra-ui/react'
import { Subscription_Plan_Type_Enum } from '@gql'
import { CustomerBillingDetails } from '@rolebase/shared/model/subscription'
import { AddressElement, Elements } from '@stripe/react-stripe-js'
import {
  Stripe,
  StripeAddressElementChangeEvent,
  StripeElementLocale,
  StripeElements,
} from '@stripe/stripe-js'
import React, { FormEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { track } from 'src/analytics'
import { trpc } from 'src/trpc'
import { useSubscriptionContext } from '../contexts/SubscriptionContext'
import { useStripeAppearance } from '../hooks/useStripeAppearance'
import PaymentStep from './PaymentStep'
import StripePaymentForm from './StripePaymentForm'
import SubscriptionSummary from './SubscriptionSummary'

interface Props {
  planType: Subscription_Plan_Type_Enum
  // The subscription is running, without any payment to confirm
  onSubscribed(): void
}

export default function SubscriptionPaymentStepper({
  planType,
  onSubscribed,
}: Props) {
  const { t, i18n } = useTranslation()
  const { activeStep, goToNext, goToPrevious } = useSteps({
    index: 0,
    count: 3,
  })
  const { orgId, org } = useOrgContext()
  const { subscription, refetch } = useSubscriptionContext()
  const returnPath = usePathInOrg('settings/subscription')
  const toast = useToast()
  const [loading, setLoading] = useState(false)
  const [billingDetails, setBillingDetails] = useState<CustomerBillingDetails>(
    // Known details when changing plan
    subscription?.billingDetails ?? { name: org?.name }
  )
  const [billingDetailsComplete, setBillingDetailsComplete] = useState(false)
  const [promoCode, setPromoCode] = useState<string>()
  const [stripe, setStripe] = useState<Stripe>()
  const [clientSecret, setClientSecret] = useState<string>()
  const [paymentElement, setPaymentElement] = useState<StripeElements>()
  const [paymentDetailsComplete, setPaymentDetailsComplete] = useState(false)

  const elementsOptions = {
    loader: 'always' as const,
    locale: i18n.language as StripeElementLocale,
    appearance: useStripeAppearance(),
  }

  const handleAddressChange = (event: StripeAddressElementChangeEvent) => {
    setBillingDetailsComplete(event.complete)
    if (event.complete) {
      setBillingDetails(event.value)
    }
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!stripe || !paymentElement || activeStep !== 2) return

    setLoading(true)
    track('subscription_payment_submitted', {
      plan: planType,
      promoCode: !!promoCode,
    })

    // Redirects to the return URL, unless the payment is refused
    const { error } = await stripe.confirmPayment({
      elements: paymentElement,
      confirmParams: { return_url: window.location.origin + returnPath },
    })

    track('subscription_payment_failed', {
      plan: planType,
      stage: 'confirm',
      reason: error.message,
    })
    toast({ title: error.message, status: 'error', isClosable: true })
    setLoading(false)
  }

  // Returns true when there is a payment to confirm
  const subscribe = async (): Promise<boolean> => {
    const { address, name } = billingDetails
    if (!orgId || !address) return false

    setLoading(true)
    try {
      const result = await trpc.orgSubscription.subscribeOrg.mutate({
        orgId,
        planType,
        promotionCode: promoCode,
        address,
        name,
      })

      if (result.isFreeOrTrial) {
        toast({
          title: t('SubscriptionPlans.subscriptionSuccess'),
          description: t('SubscriptionPlans.subscriptionCreated'),
          status: 'success',
        })
        await refetch()
        onSubscribed()
        return false
      }

      setClientSecret(result.clientSecret)
      setPaymentDetailsComplete(false)
      return true
    } catch (e: any) {
      const hasOpenInvoice = e?.data?.code === 'CONFLICT'
      const isRefused = e?.data?.code === 'PAYMENT_REQUIRED'
      track('subscription_payment_failed', {
        plan: planType,
        stage: 'intent',
        reason: hasOpenInvoice ? 'open_invoice' : e?.message,
      })
      toast({
        title: hasOpenInvoice
          ? t('SubscriptionTabs.openInvoice.title')
          : isRefused
            ? t('SubscriptionPlans.paymentFailed')
            : t('common.errorRetry'),
        description: hasOpenInvoice
          ? t('SubscriptionTabs.openInvoice.blocked')
          : isRefused
            ? t('SubscriptionPlans.paymentFailedInfo')
            : t('common.errorContact'),
        duration: 10000,
        isClosable: true,
        status: 'error',
      })
      return false
    } finally {
      setLoading(false)
    }
  }

  const handleNext = async () => {
    if (activeStep === 0) {
      track('subscription_billing_submitted', {
        plan: planType,
        country: billingDetails.address?.country,
      })
    }
    if (activeStep === 1 && !(await subscribe())) return
    goToNext()
  }

  return (
    <form onSubmit={handleSubmit}>
      <Stepper
        index={activeStep}
        orientation="vertical"
        gap="0"
        // Step takes no style prop, and fits its content by default
        sx={{ '& > .chakra-step': { w: '100%' } }}
      >
        <PaymentStep label={t('SubscriptionTabs.paymentModal.details')}>
          <Elements stripe={stripePromise} options={elementsOptions}>
            <AddressElement
              onChange={handleAddressChange}
              options={{
                mode: 'billing',
                defaultValues: {
                  name: billingDetails.name,
                  address: (billingDetails.address as any) ?? {
                    country: 'FR',
                  },
                },
              }}
            />
          </Elements>
        </PaymentStep>

        <PaymentStep label={t('SubscriptionTabs.paymentModal.summary')}>
          <SubscriptionSummary
            planType={planType}
            billingDetails={billingDetails}
            promoCode={promoCode}
            onPromoCodeChange={setPromoCode}
          />
        </PaymentStep>

        <PaymentStep label={t('SubscriptionTabs.paymentModal.payment')}>
          {clientSecret && (
            <Elements
              stripe={stripePromise}
              options={{ ...elementsOptions, clientSecret }}
            >
              <StripePaymentForm
                onElementChange={setPaymentElement}
                onStripeChange={setStripe}
                onValidityChanged={setPaymentDetailsComplete}
              />
            </Elements>
          )}
        </PaymentStep>
      </Stepper>

      <Flex py={2}>
        <Button
          isDisabled={activeStep === 0 || loading}
          mr={4}
          leftIcon={<ChevronLeftIcon />}
          onClick={goToPrevious}
          variant="ghost"
        >
          {t('SubscriptionTabs.paymentModal.prev')}
        </Button>

        <Spacer />

        {activeStep < 2 ? (
          <Button
            // Without a key, React turns this button into the submit one during
            // the click, which submits the form
            key="next"
            isLoading={loading}
            isDisabled={activeStep === 0 && !billingDetailsComplete}
            colorScheme="blue"
            onClick={handleNext}
          >
            {activeStep === 0
              ? t('SubscriptionTabs.paymentModal.next')
              : subscription
                ? t('SubscriptionTabs.paymentModal.confirmChange')
                : t('SubscriptionTabs.paymentModal.toPayment')}
          </Button>
        ) : (
          <Button
            key="confirm"
            isLoading={loading}
            isDisabled={!paymentDetailsComplete}
            type="submit"
            colorScheme="blue"
          >
            {t('SubscriptionTabs.paymentModal.confirm')}
          </Button>
        )}
      </Flex>
    </form>
  )
}
