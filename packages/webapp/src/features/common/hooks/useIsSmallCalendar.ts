import { useMediaQuery } from '@chakra-ui/react'

// True on screens too narrow for the columns of the calendar week view
export default function useIsSmallCalendar(): boolean {
  const [isSmallCalendar] = useMediaQuery('(max-width: 700px)', { ssr: false })
  return isSmallCalendar
}
