import { Text, useColorMode } from '@chakra-ui/react'
import FullCalendar, {
  CalendarOptions,
  DayHeaderInfo,
  ListDayHeaderInnerInfo,
  SlotHeaderInfo,
} from '@fullcalendar/react'
import dayGridPlugin from '@fullcalendar/react/daygrid'
import interactionPlugin from '@fullcalendar/react/interaction'
import listPlugin from '@fullcalendar/react/list'
import localeDe from '@fullcalendar/react/locales/de'
import localeFr from '@fullcalendar/react/locales/fr'
import classicThemePlugin from '@fullcalendar/react/themes/classic'
import timeGridPlugin from '@fullcalendar/react/timegrid'
import rrulePlugin from '@fullcalendar/rrule'
import { format } from 'date-fns'
import React, { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import useDateLocale from '../hooks/useDateLocale'
import useIsSmallCalendar from '../hooks/useIsSmallCalendar'

import '@fullcalendar/react/skeleton.css'
import '@fullcalendar/react/themes/classic/theme.css'
// Palette and customizations, loaded after FullCalendar's stylesheets
import '../styles/fullcalendar.css'

const locales = [localeFr, localeDe]

const plugins = [
  dayGridPlugin,
  timeGridPlugin,
  listPlugin,
  interactionPlugin,
  rrulePlugin,
  classicThemePlugin,
]

const titleFormat = {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
} as const

const monthTitleFormat = { year: 'numeric', month: 'long' } as const

const views = { dayGridMonth: { titleFormat: monthTitleFormat } }

const smallScreenTitleFormat = { ...titleFormat, month: 'short' } as const

export default function Calendar(props: CalendarOptions) {
  const {
    i18n: { language },
  } = useTranslation()
  const { colorMode } = useColorMode()
  const dateLocale = useDateLocale()
  const isSmallScreen = useIsSmallCalendar()

  const dayHeaderContent = useCallback(
    ({ date, isToday, view }: DayHeaderInfo) => (
      <>
        <Text
          fontSize="sm"
          fontWeight="normal"
          color={isToday ? 'brand' : 'gray.500'}
        >
          {format(date, 'eee', {
            locale: dateLocale,
          })
            .substring(0, 3)
            .toUpperCase()}
        </Text>

        {(view.type === 'timeGridWeek' || view.type === 'timeGridDay') && (
          <Text
            fontSize="3xl"
            color={isToday ? 'brand' : 'gray.700'}
            _dark={{
              color: isToday ? 'brand' : 'gray.300',
            }}
          >
            {format(date, 'd', { locale: dateLocale })}
          </Text>
        )}
      </>
    ),
    [dateLocale]
  )

  const listDayHeaderContent = useCallback(
    ({ date, isToday }: ListDayHeaderInnerInfo) => (
      <Text
        fontSize="sm"
        fontWeight="bold"
        textAlign="left"
        color={isToday ? 'brand' : 'gray.500'}
      >
        {format(date, 'eeee', {
          locale: dateLocale,
        }).toUpperCase()}
      </Text>
    ),
    [dateLocale]
  )

  const slotHeaderContent = useCallback(
    ({ date }: SlotHeaderInfo) => '  ' + (date.getHours() || ''),
    []
  )

  return (
    <FullCalendar
      height="100%"
      locale={language}
      locales={locales}
      plugins={plugins}
      colorScheme={colorMode}
      scopeClass="rb-calendar-scope"
      borderless
      // Navigation and views are outside of the calendar (see controller)
      headerToolbar={false}
      titleFormat={isSmallScreen ? smallScreenTitleFormat : titleFormat}
      views={views}
      slotHeaderContent={slotHeaderContent}
      slotHeaderClass="rb-calendar-slot-header"
      slotLaneClass={({ isMinor }) =>
        isMinor ? 'rb-calendar-slot-minor' : 'rb-calendar-slot-major'
      }
      dayHeaderContent={dayHeaderContent}
      dayHeaderClass="rb-calendar-day-header"
      listDayHeaderContent={listDayHeaderContent}
      listDayAltFormat={false}
      eventClass="rb-calendar-event"
      noEventsClass="rb-calendar-no-events"
      listItemEventTimeClass="rb-calendar-list-event-time"
      blockEventClass="rb-calendar-block-event"
      blockEventTimeClass={({ isShort }) =>
        isShort && 'rb-calendar-event-time-short'
      }
      columnEventTitleClass={({ isShort }) =>
        !isShort && 'rb-calendar-event-title-wrap'
      }
      initialView={isSmallScreen ? 'listWeek' : 'timeGridWeek'}
      scrollTime="07:00:00"
      contentHeight="1800px"
      expandRows
      snapDuration={{ minutes: 15 }}
      // Show time and title on one line for events shorter than 45 minutes
      eventShortHeight={45}
      eventMinHeight={20}
      slotEventOverlap={false}
      weekends={false}
      allDaySlot={false}
      nowIndicator
      {...props}
    />
  )
}
