import { useCallback, useRef } from 'react'
import { useNavigate } from 'react-router'
import useQueryParams from './useQueryParams'

// Return query params and a function to update them
// With `replace`, the change replaces the current history entry instead of adding one

export default function useUpdatableQueryParams<
  Params extends Record<string, string>,
>() {
  const navigate = useNavigate()
  const params = useQueryParams<Params>()

  // We use a timeout to batch changes
  const timeoutRef = useRef<number>(0)
  const pendingParams = useRef<Params | undefined>(undefined)
  // Replace only if every batched change asked for it
  const pendingReplace = useRef(true)

  // Update params in URL
  const applyParams = useCallback(() => {
    navigate(`?${new URLSearchParams(pendingParams.current).toString()}`, {
      replace: pendingReplace.current,
    })
    pendingParams.current = undefined
    pendingReplace.current = true
  }, [])

  // Change some filters
  const changeParams = useCallback(
    (changedParams: Partial<Params>, options?: { replace?: boolean }) => {
      if (!options?.replace) pendingReplace.current = false
      const newParams = {
        ...(pendingParams.current || params),
        ...changedParams,
      }

      // Remove keys that have undefined value
      Object.keys(newParams).forEach((key) => {
        if (typeof newParams[key] === 'undefined') {
          delete newParams[key]
        }
      })

      pendingParams.current = newParams as Params
      clearTimeout(timeoutRef.current)
      timeoutRef.current = window.setTimeout(applyParams, 0)
    },
    [params]
  )

  return { params, changeParams }
}
