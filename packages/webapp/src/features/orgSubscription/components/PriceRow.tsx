import { HStack, Text } from '@chakra-ui/react'
import React, { ReactNode } from 'react'

interface Props {
  label: string
  isTotal?: boolean
  children: ReactNode
}

export default function PriceRow({ label, isTotal, children }: Props) {
  return (
    <HStack justifyContent="space-between" alignItems="end" fontSize={14}>
      <Text>{label}</Text>
      <Text
        color="gray.600"
        _dark={{ color: 'gray.200' }}
        fontSize={isTotal ? 18 : undefined}
      >
        {children}
      </Text>
    </HStack>
  )
}
