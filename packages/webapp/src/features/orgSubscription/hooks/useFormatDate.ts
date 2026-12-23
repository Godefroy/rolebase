import useDateLocale from '@/common/hooks/useDateLocale'
import { format } from 'date-fns'
import { useCallback } from 'react'

// Full date in the user's language
export default function useFormatDate() {
  const locale = useDateLocale()
  return useCallback(
    (date: string) => format(new Date(date), 'PPP', { locale }),
    [locale]
  )
}
