import {
  addLink,
  createListItem,
  createText,
  Doc,
  serialize,
} from './markdownDoc'

const bulletPattern = /^\s*[•◦▪‣·*+-]\s+/
const numberPattern = /^\s*(\d+)[.)]\s+/
const separatorPattern = /^\s*([-=_*])\1{2,}\s*$/
const urlPattern = /https?:\/\/[^\s<>"]+/g

// Convert a plain text, as found in the Excel and CSV exports of Talkspirit, to
// markdown: paragraphs, bullet lists and links
export function textToMarkdown(text: string | undefined): string {
  return serialize(textToDoc(text))
}

// Convert texts holding one item per line to a single markdown list
export function linesToMarkdown(...texts: Array<string | undefined>): string {
  const items = texts
    .flatMap(splitLines)
    .map((line) => line.replace(bulletPattern, '').trim())
    .filter(Boolean)
    .map((line) =>
      createListItem([{ type: 'paragraph', content: lineToDoc(line) }])
    )
  if (items.length === 0) return ''
  return serialize([{ type: 'bulletList', content: items }])
}

export function textToDoc(text: string | undefined): Doc[] {
  const nodes: Doc[] = []
  let paragraph: Doc[] | undefined

  for (const line of splitLines(text)) {
    if (!line.trim()) {
      paragraph = undefined
      continue
    }

    // Markdown would read a separator as a title underline
    if (separatorPattern.test(line)) {
      paragraph = undefined
      nodes.push({ type: 'horizontalRule' })
      continue
    }

    const number = line.match(numberPattern)
    if (number || bulletPattern.test(line)) {
      paragraph = undefined
      const type = number ? 'orderedList' : 'bulletList'
      const text = line.replace(number ? numberPattern : bulletPattern, '')
      const item = createListItem([
        { type: 'paragraph', content: lineToDoc(text.trim()) },
      ])
      // Group consecutive items in the same list
      const previous = nodes[nodes.length - 1]
      if (previous?.type === type) {
        previous.content!.push(item)
      } else {
        nodes.push({
          type,
          attrs: number ? { start: Number(number[1]) } : undefined,
          content: [item],
        })
      }
      continue
    }

    if (paragraph) {
      paragraph.push({ type: 'hardBreak' })
    } else {
      paragraph = []
      nodes.push({ type: 'paragraph', content: paragraph })
    }
    paragraph.push(...lineToDoc(line.trim()))
  }

  return nodes
}

function splitLines(text: string | undefined): string[] {
  return text ? text.replace(/\r\n?/g, '\n').split('\n') : []
}

// Text of a line, with its URLs as links
function lineToDoc(line: string): Doc[] {
  const nodes: Doc[] = []
  let index = 0
  for (const match of line.matchAll(urlPattern)) {
    let url = match[0]
    // A closing parenthesis without its opening one ends the URL
    if (!url.includes('(')) url = url.split(')')[0]
    // Punctuation that follows a URL is not part of it
    url = url.replace(/[.,;:!?\]]+$/, '')
    nodes.push(...createText(line.slice(index, match.index)))
    nodes.push(...addLink(createText(url), url))
    index = match.index + url.length
  }
  nodes.push(...createText(line.slice(index)))
  return nodes
}
