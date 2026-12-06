import { useMediaQuery } from '@chakra-ui/react'

// True with a mouse or trackpad, where a keyboard is at hand. False on touch
// screens (phones, tablets), where keyboard shortcuts are of no use.
export default function useHasKeyboard() {
  const [hasKeyboard] = useMediaQuery('(hover: hover) and (pointer: fine)', {
    ssr: false,
  })
  return hasKeyboard
}
