import {
  IconButton,
  IconButtonProps,
  Menu,
  MenuButton,
  MenuList,
  Portal,
} from '@chakra-ui/react'
import React, { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { MoreIcon } from 'src/icons'
import { menuListProps } from './menuListProps'

interface Props extends Omit<IconButtonProps, 'aria-label' | 'children'> {
  // The menu items to render, composed from the reusable *MenuItem atoms
  // (EditMenuItem, DeleteMenuItem, …) plus any caller-specific MenuItem.
  children: ReactNode
  onOpen?(): void
  onClose?(): void
}

export default function ActionsMenu({
  children,
  onOpen,
  onClose,
  ...props
}: Props) {
  const { t } = useTranslation()

  return (
    <Menu size="sm" isLazy onOpen={onOpen} onClose={onClose}>
      <MenuButton
        aria-label={t('ActionsMenu.label')}
        as={IconButton}
        icon={<MoreIcon size={20} />}
        variant="ghost"
        size="sm"
        {...props}
      />

      <Portal>
        <MenuList {...menuListProps}>{children}</MenuList>
      </Portal>
    </Menu>
  )
}
