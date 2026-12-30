import { describe, expect, it } from 'vitest'
import { linesToMarkdown, textToMarkdown } from './plainText'

describe('textToMarkdown', () => {
  it('keeps paragraphs, line breaks and lists', () => {
    expect(
      textToMarkdown(
        'First line\nSecond line\n\n• One\n- Two\nAfter\n1. Step\n2) Next\n---\nEnd'
      )
    ).toBe(
      [
        'First line  \nSecond line',
        '- One\n- Two',
        'After',
        '1. Step\n2. Next',
        '---',
        'End',
      ].join('\n\n')
    )
  })

  it('escapes markdown and links URLs', () => {
    expect(textToMarkdown('Use *stars* and <tags>')).toBe(
      'Use \\*stars\\* and &lt;tags&gt;'
    )
    expect(
      textToMarkdown('See https://example.com/a_b, or (https://example.com/c).')
    ).toBe(
      'See [https://example.com/a\\_b](https://example.com/a_b), or ([https://example.com/c](https://example.com/c)).'
    )
  })

  it('returns an empty text for an empty cell', () => {
    expect(textToMarkdown(undefined)).toBe('')
    expect(textToMarkdown(' \n ')).toBe('')
  })
})

describe('linesToMarkdown', () => {
  it('makes one list from the lines of several cells', () => {
    expect(
      linesToMarkdown('One\n\n• Two\r\nThree', '', undefined, 'Four')
    ).toBe('- One\n- Two\n- Three\n- Four')
    expect(linesToMarkdown('', undefined)).toBe('')
  })
})
