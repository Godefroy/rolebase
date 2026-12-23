import { Button, ButtonProps, useDisclosure } from '@chakra-ui/react'
import { Subscription_Plan_Type_Enum } from '@gql'
import React from 'react'
import { ChevronRightIcon } from 'src/icons'
import { useSubscriptionContext } from '../contexts/SubscriptionContext'
import SubscriptionPaymentModal from '../modals/SubscriptionPaymentModal'

interface Props extends ButtonProps {
  planType: Subscription_Plan_Type_Enum
}

export default function SubscribeButton({ planType, ...buttonProps }: Props) {
  const { openInvoice } = useSubscriptionContext()
  const { isOpen, onOpen, onClose } = useDisclosure()

  return (
    <>
      <Button
        rightIcon={<ChevronRightIcon size="1em" />}
        isDisabled={!!openInvoice}
        onClick={onOpen}
        {...buttonProps}
      />
      {isOpen && (
        <SubscriptionPaymentModal
          isOpen
          onClose={onClose}
          planType={planType}
        />
      )}
    </>
  )
}
