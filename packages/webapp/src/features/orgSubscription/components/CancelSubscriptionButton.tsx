import { Button, ButtonProps, useDisclosure } from '@chakra-ui/react'
import React from 'react'
import CancelSubscriptionModal from '../modals/CancelSubscriptionModal'

// Stays available with an open invoice: cancelling never depends on a payment
export default function CancelSubscriptionButton(buttonProps: ButtonProps) {
  const { isOpen, onOpen, onClose } = useDisclosure()

  return (
    <>
      <Button onClick={onOpen} {...buttonProps} />
      <CancelSubscriptionModal isOpen={isOpen} onClose={onClose} />
    </>
  )
}
