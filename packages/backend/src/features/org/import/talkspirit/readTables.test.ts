import { describe, expect, it } from 'vitest'
import { readTables } from './readTables'
import {
  createCsv,
  createWorkbook,
  createZip,
  governanceCells,
  itemsCells,
} from './testFixtures'

const governanceWorkbook = () => ({
  name: 'governance-export.xlsx',
  data: createWorkbook(governanceCells),
})
const itemsWorkbook = () => ({
  name: 'checklists-metrics.xlsx',
  data: createWorkbook(itemsCells),
})
const csvFiles = (tables: Record<string, string[][]>) =>
  Object.entries(tables).map(([name, cells]) => ({
    name: `${name}.csv`,
    data: createCsv(cells),
  }))
const csvArchive = (tables: Record<string, string[][]>, folder = '') => ({
  name: 'governance-export.zip',
  data: createZip(
    Object.fromEntries(
      csvFiles(tables).map((file) => [folder + file.name, file.data])
    )
  ),
})

describe('readTables', () => {
  it('reads the Excel export', async () => {
    const tables = await readTables([governanceWorkbook()])

    expect(Object.keys(tables).sort()).toEqual([
      'assignments',
      'circles',
      'documents',
      'policies',
      'roles',
    ])
    expect(tables.documents).toEqual([])
    expect(tables.circles).toHaveLength(3)
    expect(tables.circles![1]).toEqual({
      circle_id: 'c-root',
      circle_name: 'Acme',
      parent_circle_id: '',
      parent_circle_name: '',
      decision_makers: '2',
      other_members: '0',
      roles: '2',
      sub_circles: '2',
      purpose: 'Make work simple',
      domains: 'Brand\nWebsite',
      accountabilities: 'Set the strategy\nShare the results',
      Stratégie: 'Grow in Europe\nStay independent',
    })
    // Dates and booleans are written as in the CSV export
    expect(tables.assignments![1]).toMatchObject({
      since: '2024-02-01',
      until: '2025-01-01',
      scope: 'Mobile app',
      decision_maker: 'true',
      circle_admin: 'false',
    })
  })

  it('reads the same tables from the CSV export', async () => {
    const fromExcel = await readTables([governanceWorkbook()])

    // Zip archive, as exported
    expect(await readTables([csvArchive(governanceCells)])).toEqual(fromExcel)
    // Archive made again from its folder on macOS
    const archive = createZip({
      'export/.DS_Store': Buffer.from('x'),
      '__MACOSX/export/._circles.csv': Buffer.from('x'),
      'export/notes.csv': Buffer.from('a,b'),
      ...Object.fromEntries(
        csvFiles(governanceCells).map((f) => [`export/${f.name}`, f.data])
      ),
    })
    expect(await readTables([{ name: 'export.zip', data: archive }])).toEqual(
      fromExcel
    )
    // Files of an archive that the browser opened, one downloaded twice
    const files = csvFiles(governanceCells)
    files[0].name = 'circles (1).csv'
    expect(await readTables(files)).toEqual(fromExcel)
  })

  it('adds checklists and metrics from their own export', async () => {
    const tables = await readTables([itemsWorkbook(), governanceWorkbook()])
    expect(tables.checklists).toHaveLength(4)
    expect(tables.metrics).toHaveLength(1)
    expect(tables.checklists![0]).toMatchObject({
      role_id: 'r-product-design',
      recurrence: 'WEEKLY',
      last_check_date: '2026-01-05',
      assignees: 'Alice Martin\nBob Durand',
    })

    expect(
      await readTables([csvArchive(governanceCells), ...csvFiles(itemsCells)])
    ).toEqual(tables)
  })

  it.each([
    [
      'the Excel export of the former Holaspirit app',
      () => [
        {
          name: 'holaspirit.xlsx',
          data: createWorkbook({ members: [['Email']], 'Circles & Roles': [] }),
        },
      ],
      'Unexpected sheets in "holaspirit.xlsx": Members, Circles & Roles. Expected the Excel or CSV export of the structure of Talkspirit',
    ],
    [
      'checklists and metrics alone',
      () => [itemsWorkbook()],
      'Missing circles and roles',
    ],
    [
      'a table in two files',
      () => [governanceWorkbook(), csvArchive(governanceCells)],
      'is in several files',
    ],
    [
      'a table without its columns',
      () =>
        csvFiles({
          ...governanceCells,
          roles: [['role_id', 'name']],
        }),
      'Missing columns in table "roles": circle_id, role_name',
    ],
    [
      'an unknown CSV file',
      () => [{ name: 'export.csv', data: createCsv([['a']]) }],
      'Unexpected file "export.csv"',
    ],
    [
      'an archive without tables',
      () => [
        { name: 'photos.zip', data: createZip({ 'a.txt': Buffer.from('a') }) },
      ],
      'No known table in "photos.zip"',
    ],
    [
      'a broken archive',
      () => [
        { name: 'broken.xlsx', data: Buffer.from('PK\u0003\u0004broken') },
      ],
      'Unreadable file "broken.xlsx"',
    ],
    [
      'two circles without parent',
      () =>
        csvFiles({
          ...governanceCells,
          circles: governanceCells.circles.map((row, i) =>
            i === 1 ? row.map((v) => (v === 'c-root' ? '' : v)) : row
          ),
        }),
      'Expected one circle without parent, found 2',
    ],
    [
      'circles that never reach the top',
      () =>
        csvFiles({
          ...governanceCells,
          circles: [
            ...governanceCells.circles,
            ['c-a', 'A', 'c-b'],
            ['c-b', 'B', 'c-a'],
          ],
        }),
      'Unexpected row 5 in table "circles": unknown parent circle',
    ],
    [
      'a role outside of the circles',
      () =>
        csvFiles({
          ...governanceCells,
          roles: [...governanceCells.roles, ['c-gone', 'r-gone', '', 'Ghost']],
        }),
      'Unexpected row 8 in table "roles": unknown circle',
    ],
  ])('refuses %s', async (_, getFiles, message) => {
    await expect(readTables(getFiles())).rejects.toThrow(message)
  })
})
