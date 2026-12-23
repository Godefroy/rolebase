import useIsSmallCalendar from '@/common/hooks/useIsSmallCalendar'
import {
  Box,
  Button,
  ButtonGroup,
  Menu,
  MenuButton,
  MenuItemOption,
  MenuList,
  MenuOptionGroup,
} from '@chakra-ui/react'
import { CalendarController } from '@fullcalendar/react'
import React, { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { ChevronDownIcon } from 'src/icons'

interface Props {
  controller: CalendarController
}

const views = [
  'dayGridMonth',
  'timeGridWeek',
  'timeGridDay',
  'listWeek',
] as const

// Calendar view: buttons, or a menu when the page header is narrow
export default function MeetingsViewSwitch({ controller }: Props) {
  const { t } = useTranslation()
  const isSmallCalendar = useIsSmallCalendar()
  const currentView = views.find((view) => view === controller.view?.type)

  const availableViews = isSmallCalendar
    ? views.filter((view) => view !== 'timeGridWeek')
    : views

  const handleMenuChange = useCallback(
    (view: string | string[]) => {
      if (typeof view === 'string') controller.changeView(view)
    },
    [controller]
  )

  return (
    <>
      <ButtonGroup
        className="page-header-inline-only"
        isAttached
        variant="outline"
        size="sm"
        my={2}
      >
        {availableViews.map((view) => (
          <Button
            key={view}
            fontWeight={view === currentView ? 'bold' : 'normal'}
            isActive={view === currentView}
            aria-pressed={view === currentView}
            onClick={() => controller.changeView(view)}
          >
            {t(`MeetingsViewSwitch.${view}`)}
          </Button>
        ))}
      </ButtonGroup>

      <Box className="page-header-stacked-only" my={2}>
        <Menu>
          <MenuButton
            as={Button}
            size="sm"
            variant="outline"
            fontWeight="normal"
            rightIcon={<ChevronDownIcon size="1em" />}
          >
            {currentView && t(`MeetingsViewSwitch.${currentView}`)}
          </MenuButton>
          <MenuList zIndex={2000}>
            <MenuOptionGroup
              type="radio"
              value={currentView}
              onChange={handleMenuChange}
            >
              {availableViews.map((view) => (
                <MenuItemOption key={view} value={view}>
                  {t(`MeetingsViewSwitch.${view}`)}
                </MenuItemOption>
              ))}
            </MenuOptionGroup>
          </MenuList>
        </Menu>
      </Box>
    </>
  )
}
