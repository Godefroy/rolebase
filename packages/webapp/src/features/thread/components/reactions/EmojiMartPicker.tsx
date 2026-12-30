import { Box } from '@chakra-ui/react'
import { Picker } from 'emoji-mart'
import React, { useEffect, useRef } from 'react'

// Options of the emoji-mart picker
// https://github.com/missive/emoji-mart#options--props
type Props = Record<string, unknown>

// Mounts the emoji-mart web component, which has no React 19 wrapper
export default function EmojiMartPicker(props: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const pickerRef = useRef<Picker | null>(null)

  // Pass new props to the mounted picker
  useEffect(() => {
    pickerRef.current?.update(props)
  })

  useEffect(() => {
    pickerRef.current = new Picker({ ...props, ref: containerRef })
    return () => {
      pickerRef.current = null
    }
  }, [])

  return <Box ref={containerRef} />
}
