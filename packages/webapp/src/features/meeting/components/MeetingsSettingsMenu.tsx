import { pageHeaderButtonSize } from '@/common/atoms/PageHeader'
import useOrgMember from '@/member/hooks/useOrgMember'
import useUserMetadata from '@/user/hooks/useUserMetadata'
import {
  Box,
  IconButton,
  Menu,
  MenuButton,
  MenuItem,
  MenuList,
  Tooltip,
  useDisclosure,
} from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import {
  AppsIcon,
  CopyIcon,
  ExportIcon,
  HideIcon,
  MeetingRecurringIcon,
  SettingsIcon,
  ShowIcon,
} from 'src/icons'
import MeetingExportModal from '../modals/MeetingExportModal'
import MeetingRecurringListModal from '../modals/MeetingRecurringListModal'
import MeetingTemplateListModal from '../modals/MeetingTemplateListModal'

export default function MeetingsSettingsMenu() {
  const { t } = useTranslation()
  const isMember = useOrgMember()

  // Show/hide weekends
  const { metadata, setMetadata } = useUserMetadata()
  const weekend = metadata?.calendarShowWeekend ?? false

  // Modals
  const templatesModal = useDisclosure()
  const recurringListModal = useDisclosure()
  const exportModal = useDisclosure()

  return (
    <>
      <Menu placement="bottom-end">
        <Tooltip label={t('MeetingsPage.settings')} hasArrow>
          {/* Square button: MenuButton ignores padding props */}
          <Box sx={{ '& > button': { paddingInline: 0 } }}>
            <MenuButton
              as={IconButton}
              aria-label={t('MeetingsPage.settings')}
              size={pageHeaderButtonSize}
              variant="outline"
              icon={<SettingsIcon size={20} />}
            />
          </Box>
        </Tooltip>
        <MenuList zIndex={2000}>
          {isMember && (
            <>
              <MenuItem
                icon={<CopyIcon size={20} />}
                onClick={templatesModal.onOpen}
              >
                {t('MeetingsPage.templates')}
              </MenuItem>
              <MenuItem
                icon={<MeetingRecurringIcon size={20} />}
                onClick={recurringListModal.onOpen}
              >
                {t('MeetingsPage.recurring')}
              </MenuItem>
            </>
          )}
          <MenuItem
            icon={weekend ? <HideIcon size={20} /> : <ShowIcon size={20} />}
            onClick={() => setMetadata('calendarShowWeekend', !weekend)}
          >
            {weekend
              ? t('MeetingsPage.hideWeekend')
              : t('MeetingsPage.showWeekend')}
          </MenuItem>
          <MenuItem
            icon={<ExportIcon size={20} />}
            onClick={exportModal.onOpen}
          >
            {t('MeetingsPage.export')}
          </MenuItem>
          <MenuItem as={Link} to="/apps" icon={<AppsIcon size={20} />}>
            {t('MeetingsPage.apps')}
          </MenuItem>
        </MenuList>
      </Menu>

      {templatesModal.isOpen && (
        <MeetingTemplateListModal isOpen onClose={templatesModal.onClose} />
      )}

      {recurringListModal.isOpen && (
        <MeetingRecurringListModal
          isOpen
          onClose={recurringListModal.onClose}
        />
      )}

      {exportModal.isOpen && (
        <MeetingExportModal isOpen onClose={exportModal.onClose} />
      )}
    </>
  )
}
