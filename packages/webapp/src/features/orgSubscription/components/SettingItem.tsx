import { Box, Button, Flex, Text } from '@chakra-ui/react'
import React, { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

interface Props {
  label: string
  children: ReactNode
  onEdit(): void
}

export default function SettingItem({ label, children, onEdit }: Props) {
  const { t } = useTranslation()

  return (
    <Flex align="center" gap={4} py={4}>
      <Flex
        flex={1}
        minW={0}
        direction={{ base: 'column', md: 'row' }}
        columnGap={4}
      >
        <Text w={{ md: 52 }} flexShrink={0} color="gray.500">
          {label}
        </Text>
        <Box flex={1} minW={0} overflowWrap="anywhere">
          {children || <Text color="gray.500">{t('common.none')}</Text>}
        </Box>
      </Flex>
      <Button
        size="sm"
        variant="outline"
        aria-label={`${t('common.edit')} - ${label}`}
        onClick={onEdit}
      >
        {t('common.edit')}
      </Button>
    </Flex>
  )
}
