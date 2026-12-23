import {
  Button,
  ButtonGroup,
  Flex,
  Heading,
  IconButton,
} from '@chakra-ui/react'
import { CalendarController } from '@fullcalendar/react'
import React from 'react'
import { ChevronLeftIcon, ChevronRightIcon } from 'src/icons'

interface Props {
  controller: CalendarController
}

// Dates shown in the calendar, with the buttons to change them
export default function MeetingsDateNav({ controller }: Props) {
  const { prev, today, next } = controller.getButtonState()

  return (
    <Flex
      align="center"
      columnGap={{ base: 3, md: 4 }}
      px={{ base: 4, md: 8 }}
      py={4}
    >
      <ButtonGroup isAttached variant="outline" size="sm" flexShrink={0}>
        <IconButton
          aria-label={prev.hint}
          icon={<ChevronLeftIcon size={16} />}
          isDisabled={prev.isDisabled}
          onClick={() => controller.prev()}
        />
        <Button
          aria-label={today.hint}
          fontWeight="normal"
          isDisabled={today.isDisabled}
          onClick={() => controller.today()}
        >
          {today.text}
        </Button>
        <IconButton
          aria-label={next.hint}
          icon={<ChevronRightIcon size={16} />}
          isDisabled={next.isDisabled}
          onClick={() => controller.next()}
        />
      </ButtonGroup>

      <Heading as="h2" size={{ base: 'sm', md: 'md' }} aria-live="polite">
        {controller.view?.title}
      </Heading>
    </Flex>
  )
}
