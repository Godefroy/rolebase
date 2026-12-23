import { Box, BoxProps, Text } from '@chakra-ui/react'
import React from 'react'

interface Props extends BoxProps {
  label: string
}

export default function LabeledValue({ label, children, ...boxProps }: Props) {
  return (
    <Box {...boxProps}>
      <Text fontSize="sm" color="gray.500" mb={1}>
        {label}
      </Text>
      {children}
    </Box>
  )
}
