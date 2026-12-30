// Parse a CSV text (RFC 4180): comma separator, values optionally quoted, with
// doubled quotes and line breaks inside quoted values.
// Returns the rows that hold at least one value.
export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let value = ''
  let quoted = false

  const endValue = () => {
    row.push(value)
    value = ''
  }
  const endRow = () => {
    endValue()
    if (row.some((v) => v !== '')) rows.push(row)
    row = []
  }

  // Excel only reads UTF-8 files that start with a byte order mark
  const input = text.replace(/^\uFEFF/, '')

  for (let i = 0; i < input.length; i++) {
    const char = input[i]
    if (quoted) {
      if (char !== '"') {
        value += char
      } else if (input[i + 1] === '"') {
        value += '"'
        i++
      } else {
        quoted = false
      }
    } else if (char === '"') {
      quoted = true
    } else if (char === ',') {
      endValue()
    } else if (char === '\n') {
      endRow()
    } else if (char !== '\r' || input[i + 1] !== '\n') {
      value += char
    }
  }
  if (value !== '' || row.length !== 0) endRow()

  return rows
}
