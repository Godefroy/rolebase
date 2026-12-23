import {
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalHeader,
  ModalOverlay,
  UseModalProps,
} from '@chakra-ui/react'
import { Subscription_Plan_Type_Enum } from '@gql'
import { capitalizeFirstLetter } from '@utils/capitalizeFirstLetter'
import React, { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { track } from 'src/analytics'
import SubscriptionPaymentStepper from '../components/SubscriptionPaymentStepper'

interface Props extends UseModalProps {
  planType: Subscription_Plan_Type_Enum
}

export default function SubscriptionPaymentModal({
  planType,
  ...modalProps
}: Props) {
  const { t } = useTranslation()

  useEffect(() => {
    track('subscription_plan_selected', { plan: planType })
  }, [])

  return (
    <Modal size="xl" closeOnOverlayClick={false} {...modalProps}>
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>
          {t('SubscriptionTabs.paymentModal.subscribeToPlan', {
            plan: capitalizeFirstLetter(planType.toLocaleLowerCase()),
          })}
        </ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          <SubscriptionPaymentStepper
            planType={planType}
            onSubscribed={modalProps.onClose}
          />
        </ModalBody>
      </ModalContent>
    </Modal>
  )
}
