import { describe, expect, it } from 'vitest'
import { parseCsv } from './parseCsv'

describe('parseCsv', () => {
  it('reads quoted values with separators, quotes and line breaks', () => {
    expect(
      parseCsv(
        '\uFEFFid,name,text\n1,"Doe, Jane","She said ""hi""\nthen left"\n2,,\n'
      )
    ).toEqual([
      ['id', 'name', 'text'],
      ['1', 'Doe, Jane', 'She said "hi"\nthen left'],
      ['2', '', ''],
    ])
  })

  it('accepts Windows line breaks and a missing last one', () => {
    expect(parseCsv('a,b\r\n1,"x\r\ny"\r\n2,z')).toEqual([
      ['a', 'b'],
      ['1', 'x\r\ny'],
      ['2', 'z'],
    ])
  })

  it('skips empty rows', () => {
    expect(parseCsv('a,b\n\n,\n1,2\n\n')).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ])
    expect(parseCsv('')).toEqual([])
  })
})
