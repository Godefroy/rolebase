import CircleAndMemberFilters from '@/circle/components/CircleAndMemberFilters'
import useFilterEntitiesByCircle from '@/circle/hooks/useFilterEntitiesByCircle'
import Calendar from '@/common/atoms/Calendar'
import Loading from '@/common/atoms/Loading'
import IconTextButton from '@/common/atoms/IconTextButton'
import PageHeader, { pageHeaderButtonSize } from '@/common/atoms/PageHeader'
import ScrollableLayout from '@/common/atoms/ScrollableLayout'
import TextErrors from '@/common/atoms/TextErrors'
import { Title } from '@/common/atoms/Title'
import useUpdatableQueryParams from '@/common/hooks/useUpdatableQueryParams'
import useOrgMember from '@/member/hooks/useOrgMember'
import { useOrgContext } from '@/org/contexts/OrgContext'
import { useNavigateOrg } from '@/org/hooks/useNavigateOrg'
import useFilterScopedEntitiesByMember from '@/participants/hooks/useFilterScopedEntitiesByMember'
import useUserMetadata from '@/user/hooks/useUserMetadata'
import { Box, Flex, useColorMode, useDisclosure } from '@chakra-ui/react'
import {
  DateSelectInfo,
  DatesSetInfo,
  EventChangeInfo,
  EventClickInfo,
  EventInput,
  useCalendarController,
} from '@fullcalendar/react'
import { useMeetingsByDatesSubscription, useUpdateMeetingMutation } from '@gql'
import { RRuleUTC } from '@rolebase/shared/helpers/RRuleUTC'
import { circleColor } from '@rolebase/shared/helpers/circleColor'
import { truthy } from '@rolebase/shared/helpers/truthy'
import React, { useCallback, useMemo, useState } from 'react'
import { format } from 'date-fns'
import { useTranslation } from 'react-i18next'
import { AddIcon } from 'src/icons'
import MeetingsDateNav from '../components/MeetingsDateNav'
import MeetingsSettingsMenu from '../components/MeetingsSettingsMenu'
import MeetingsViewSwitch from '../components/MeetingsViewSwitch'
import MeetingEditModal from '../modals/MeetingEditModal'
import MeetingRecurringEditModal from '../modals/MeetingRecurringEditModal'
import MeetingRecurringModal from '../modals/MeetingRecurringModal'

type Params = {
  member: string
  circle: string
  view: string
  date: string
}

// Calendar views that can be restored from the URL
const calendarViews = [
  'dayGridMonth',
  'timeGridWeek',
  'timeGridDay',
  'listWeek',
]

export default function MeetingsPage() {
  const { t } = useTranslation()
  const { params, changeParams } = useUpdatableQueryParams<Params>()
  const isMember = useOrgMember()
  const { orgId, orgData } = useOrgContext()
  const circles = orgData?.circles
  const navigate = useNavigateOrg()

  // Member param
  const memberId =
    params.member && typeof params.member === 'string'
      ? params.member
      : undefined
  const handleMemberChange = (member: string | undefined) =>
    changeParams({ member })

  // Circle param
  const circleId =
    params.circle && typeof params.circle === 'string'
      ? params.circle
      : undefined
  const handleCircleChange = (circle: string | undefined) =>
    changeParams({ circle })

  // Calendar view and date, kept in the URL to restore them when going back
  const initialView =
    params.view && calendarViews.includes(params.view) ? params.view : undefined
  const initialDate =
    params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date)
      ? params.date
      : undefined

  // Controls the calendar from the page header and the date navigation
  const calendarController = useCalendarController()

  // Colors
  const { colorMode } = useColorMode()
  const colorLightness = colorMode === 'light' ? 92 : 25

  // Dates range
  const [datesRange, setDatesRange] = useState<[Date, Date] | undefined>(
    undefined
  )

  // Subscribe to meetings
  const { data, error, loading } = useMeetingsByDatesSubscription({
    skip: !orgId || !datesRange,
    variables: {
      orgId: orgId!,
      fromDate: datesRange?.[0].toISOString()!,
      toDate: datesRange?.[1].toISOString()!,
      filters: [
        {
          archivedAt: { _is_null: true },
        },
        ...(circleId ? [{ circleId: { _eq: circleId } }] : []),
        ...(memberId
          ? [{ meeting_attendees: { memberId: { _eq: memberId } } }]
          : []),
      ],
      recurringFilters: circleId ? [{ circleId: { _eq: circleId } }] : [],
    },
  })

  // Filter meetings
  const meetings = data?.org_by_pk?.meetings

  // Filter recurring meetings
  const meetingsRecurringByScope = useFilterScopedEntitiesByMember(
    data?.org_by_pk?.meetings_recurring,
    memberId
  )
  const meetingsRecurring = useFilterEntitiesByCircle(
    meetingsRecurringByScope,
    circleId
  )

  // Prepare events for Fullcalendar
  const events = useMemo(
    () =>
      // Add events from meetings
      meetings
        ?.map((meeting): EventInput => {
          const baseEvent = {
            id: meeting.id,
            start: new Date(meeting.startDate),
            end: new Date(meeting.endDate),
          }

          // Add role name to title
          const circle = circles?.find((c) => c.id === meeting.circleId)

          if (!circle) {
            console.error('Circle not found', meeting.circleId)
            return {
              ...baseEvent,
              title: meeting.title,
              color: circleColor(colorLightness),
            }
          }

          const title = `${orgData?.getRole(circle.roleId)?.name} - ${
            meeting.title
          }`

          // Can move event or change duration?
          const isStarted = meeting.currentStepId !== null
          const isNotStarted = !isStarted && !meeting.ended
          const canEditConfig = isNotStarted

          return {
            ...baseEvent,
            title,
            color: circleColor(
              colorLightness,
              orgData?.getColor(circle.id) ?? undefined
            ),
            editable: canEditConfig,
          }
        })

        // Add events from recurring meetings
        .concat(
          (meetingsRecurring || [])
            .map((mr): EventInput | undefined => {
              // Invalid or unsafe rules are rejected by RRuleUTC
              let rrule: RRuleUTC
              try {
                rrule = new RRuleUTC(mr.rrule)
              } catch (error) {
                console.error(error)
                return undefined
              }
              const nextDate = rrule.after(new Date())
              if (!nextDate) return undefined

              // Exclude dates of meetings from the serie
              rrule.excludeDates(mr.meetings.map((m) => m.recurringDate))

              // Only show occurrences after today
              rrule.changeStartDate(nextDate)

              // Resolve circle color (can be inherited from parents)
              const circle = circles?.find((c) => c.id === mr.circleId)
              const colorHue =
                (circle ? orgData?.getColor(circle.id) : undefined) ??
                mr.circle.role.colorHue ??
                undefined

              return {
                id: mr.id,
                title: `${mr.circle.role.name} - ${mr.template.title}`,
                rrule: rrule.toString(),
                duration: {
                  minutes: mr.duration,
                },
                color: circleColor(colorLightness, colorHue),
                editable: false,
              }
            })
            .filter(truthy)
        ),
    [meetings, meetingsRecurring, circles, colorMode, orgData]
  )

  // Show/hide weekends
  const { metadata } = useUserMetadata()
  const weekend = metadata?.calendarShowWeekend ?? false

  // Modals
  const createModal = useDisclosure()
  const recurringModal = useDisclosure()
  const recurringEditModal = useDisclosure()

  // Dates for meeting creation modal
  const [startDate, setStartDate] = useState<Date | undefined>()
  const [duration, setDuration] = useState<number>(30)

  // Recurring meeting id and date for modal
  const [recurringId, setRecurringId] = useState<string | undefined>()
  const [recurringDate, setRecurringDate] = useState<Date | undefined>()

  // Handlers

  const handleCreate = useCallback(() => {
    setStartDate(undefined)
    setDuration(30)
    createModal.onOpen()
  }, [])

  const handleEventClick = useCallback(
    ({ event }: EventClickInfo) => {
      // Open meeting
      const meeting = meetings?.find((m) => m.id === event.id)
      if (meeting) {
        navigate(`meetings/${meeting.id}`)
        return
      }

      // Ope recurring meeting
      const meetingRecurring = meetingsRecurring?.find((m) => m.id === event.id)
      if (meetingRecurring && event.start) {
        setRecurringId(meetingRecurring.id)
        setRecurringDate(event.start)
        recurringModal.onOpen()
      }
    },
    [meetings, meetingsRecurring]
  )

  const handleDateClick = useCallback(
    ({ date }: { date: Date }) => {
      setStartDate(date)
      createModal.onOpen()
    },
    [meetings]
  )

  const handleSelect = useCallback(({ start, end }: DateSelectInfo) => {
    setStartDate(start)
    setDuration(Math.round((end.getTime() - start.getTime()) / (1000 * 60)))
    createModal.onOpen()
  }, [])

  const handleDatesChange = useCallback(
    ({ start, end, view }: DatesSetInfo) => {
      setDatesRange([start, end])
      changeParams(
        {
          view: view.type,
          date: format(view.currentStart, 'yyyy-MM-dd'),
        },
        { replace: true }
      )
    },
    [changeParams]
  )

  const [updateMeeting] = useUpdateMeetingMutation()

  const handleEventChange = useCallback(({ event }: EventChangeInfo) => {
    if (!event.start || !event.end) return
    updateMeeting({
      variables: {
        id: event.id,
        values: {
          startDate: event.start.toISOString(),
          endDate: event.end.toISOString(),
        },
      },
    })
  }, [])

  return (
    <Flex h="100%" flexDirection="column">
      <Title>{t('MeetingsPage.heading')}</Title>

      <ScrollableLayout
        header={
          <PageHeader
            ml={5}
            title={t('MeetingsPage.heading')}
            filters={
              <CircleAndMemberFilters
                circleId={circleId}
                memberId={memberId}
                my={2}
                onCircleChange={handleCircleChange}
                onMemberChange={handleMemberChange}
              />
            }
            actions={
              <>
                <MeetingsSettingsMenu />

                {isMember && (
                  <IconTextButton
                    aria-label={t('MeetingsPage.create')}
                    showText="wide"
                    size={pageHeaderButtonSize}
                    colorScheme="blue"
                    icon={<AddIcon size={20} />}
                    onClick={handleCreate}
                  />
                )}
              </>
            }
          >
            <MeetingsViewSwitch controller={calendarController} />
          </PageHeader>
        }
      >
        <Flex direction="column" pb={5} h="100%">
          {loading && <Loading active center />}
          <TextErrors errors={[error]} />

          <MeetingsDateNav controller={calendarController} />

          <Box flex={1} minH={0}>
            <Calendar
              controller={calendarController}
              events={events}
              weekends={weekend}
              editable={isMember}
              selectable={isMember}
              eventAllow={() => isMember}
              selectAllow={() => isMember}
              dateClick={isMember ? handleDateClick : undefined}
              select={handleSelect}
              eventClick={handleEventClick}
              eventChange={handleEventChange}
              datesSet={handleDatesChange}
              {...(initialView && { initialView })}
              {...(initialDate && { initialDate })}
            />
          </Box>
        </Flex>
      </ScrollableLayout>

      {createModal.isOpen && (
        <MeetingEditModal
          defaultStartDate={startDate}
          defaultDuration={duration}
          isOpen
          onRecurring={() => {
            createModal.onClose()
            recurringEditModal.onOpen()
          }}
          onClose={createModal.onClose}
        />
      )}

      {recurringModal.isOpen && recurringId && (
        <MeetingRecurringModal
          id={recurringId}
          defaultDate={recurringDate}
          isOpen
          onClose={recurringModal.onClose}
        />
      )}

      {recurringEditModal.isOpen && (
        <MeetingRecurringEditModal
          isOpen
          onClose={recurringEditModal.onClose}
        />
      )}
    </Flex>
  )
}
