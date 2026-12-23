import {
  Button,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Spinner,
  Text,
  UseModalProps,
} from '@chakra-ui/react'
import { useStripe } from '@stripe/react-stripe-js'
import { PaymentIntent } from '@stripe/stripe-js'
import React, { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSubscriptionContext } from '../contexts/SubscriptionContext'
import { formatPrice } from '../utils/formatPrice'

interface Props extends UseModalProps {
  clientSecret: string
}

// Result of the payment, when Stripe sends the user back to the page
export default function SubscriptionConfirmationModal({
  clientSecret,
  ...modalProps
}: Props) {
  const { t, i18n } = useTranslation()
  const stripe = useStripe()
  const { refetch } = useSubscriptionContext()
  const [paymentIntent, setPaymentIntent] = useState<PaymentIntent>()
  const [error, setError] = useState<string>()

  useEffect(() => {
    if (!stripe) return
    stripe.retrievePaymentIntent(clientSecret).then((result) => {
      setPaymentIntent(result.paymentIntent)
      setError(result.error?.message)
      // The page may have loaded just before Stripe activated the plan
      refetch()
    })
  }, [clientSecret, stripe])

  const isLoading = !paymentIntent && !error
  const isSucceeded = paymentIntent?.status === 'succeeded'
  // A SEPA debit is confirmed by the bank a few days later
  const isProcessing = paymentIntent?.status === 'processing'

  return (
    <Modal size="2xl" {...modalProps}>
      <ModalOverlay />
      <ModalContent>
        <ModalHeader textAlign="center" pt="10">
          {!isLoading &&
            t(
              isSucceeded || isProcessing
                ? 'SubscriptionPlans.subscriptionSuccess'
                : 'SubscriptionPlans.paymentFailed'
            )}
        </ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          {isLoading && <Spinner m="auto" display="block" />}
          {isSucceeded && (
            <>
              <Text>{t('SubscriptionPlans.subscriptionCreated')}</Text>
              <Text mt="2">
                {t('SubscriptionPlans.invoiceAvailable', {
                  amount: formatPrice(paymentIntent.amount, i18n.language),
                })}
              </Text>
            </>
          )}
          {isProcessing && (
            <Text>{t('SubscriptionPlans.paymentProcessing')}</Text>
          )}
          {!isLoading && !isSucceeded && !isProcessing && (
            <Text>{error ?? t('SubscriptionPlans.paymentFailedInfo')}</Text>
          )}
        </ModalBody>
        <ModalFooter>
          <Button onClick={modalProps.onClose}>{t('common.close')}</Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  )
}
