import {
  Box,
  Collapse,
  Heading,
  Step,
  StepIcon,
  StepIndicator,
  StepNumber,
  StepSeparator,
  StepStatus,
  useStepContext,
} from '@chakra-ui/react'
import React, { ReactNode } from 'react'

interface Props {
  label: string
  children: ReactNode
}

export default function PaymentStep({ label, children }: Props) {
  const { status } = useStepContext()

  return (
    <Step>
      <StepIndicator>
        <StepStatus
          complete={<StepIcon />}
          incomplete={<StepNumber />}
          active={<StepNumber />}
        />
      </StepIndicator>

      <Box flex={1} minW={0} ml={3} mr={2} pb={10}>
        <Heading
          as="h3"
          fontSize="lg"
          h="var(--stepper-indicator-size)"
          lineHeight="var(--stepper-indicator-size)"
          mb={5}
        >
          {label}
        </Heading>
        <Collapse in={status === 'active'}>
          {status === 'active' && children}
        </Collapse>
      </Box>

      <StepSeparator />
    </Step>
  )
}
