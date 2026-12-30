import * as xlsx from 'xlsx'
import { TableName } from './tables'

// Invented export, with the columns and the kinds of values of the exports of
// Talkspirit: multiline cells, quotes, separators, custom field, empty tables.
// Cells are written as in the CSV export.
export const governanceCells = {
  circles: [
    [
      'circle_id',
      'circle_name',
      'parent_circle_id',
      'parent_circle_name',
      'decision_makers',
      'other_members',
      'roles',
      'sub_circles',
      'purpose',
      'domains',
      'accountabilities',
      'Stratégie',
    ],
    [
      'c-product',
      'Product',
      'c-root',
      'Acme',
      '2',
      '1',
      '3',
      '0',
      'Build "great" products, fast',
      '',
      'Ship every week',
      '',
    ],
    [
      'c-root',
      'Acme',
      '',
      '',
      '2',
      '0',
      '2',
      '2',
      'Make work simple',
      'Brand\nWebsite',
      'Set the strategy\nShare the results',
      'Grow in Europe\nStay independent',
    ],
    ['c-sales', 'Sales', 'c-root', 'Acme', '1', '0', '1', '0', '', '', '', ''],
  ],
  roles: [
    [
      'circle_id',
      'role_id',
      'circle_name',
      'role_name',
      'from_template',
      'hiring',
      'has_holders',
      'created_at',
      'purpose',
      'domains',
      'accountabilities',
      'extra_domains',
      'extra_accountabilities',
    ],
    [
      'c-root',
      'r-root-lead',
      'Acme',
      'Leader de Cercle',
      'true',
      'false',
      'true',
      '2024-01-15',
      'Carry the purpose',
      '',
      'Assign roles\nSet priorities',
      '',
      '',
    ],
    [
      'c-root',
      'r-root-fac',
      'Acme',
      'Facilitateur.rice',
      'true',
      'false',
      'false',
      '2024-01-15',
      'Healthy meetings',
      '',
      'Facilitate meetings',
      '',
      '',
    ],
    [
      'c-product',
      'r-product-lead',
      'Product',
      'Leader de Cercle',
      'true',
      'false',
      'true',
      '2024-02-01',
      'Carry the purpose',
      '',
      'Assign roles\nSet priorities',
      '',
      '',
    ],
    [
      'c-product',
      'r-product-design',
      'Product',
      'Designer',
      'false',
      'true',
      'true',
      '2024-02-01',
      'Useful interfaces',
      'Design system',
      'Draw screens\nTest with users',
      'Icons',
      'Review pull requests',
    ],
    [
      'c-product',
      'r-product-dev',
      'Product',
      'Developer',
      'false',
      'false',
      'false',
      '2024-02-01',
      '',
      '',
      'Write code',
      '',
      '',
    ],
    [
      'c-sales',
      'r-sales-lead',
      'Sales',
      'Leader de Cercle',
      'true',
      'false',
      'true',
      '2024-03-01',
      'Carry the purpose',
      '',
      'Assign roles\nSet priorities',
      '',
      '',
    ],
  ],
  assignments: [
    [
      'member_id',
      'member_display_name',
      'member_email',
      'circle_id',
      'circle_name',
      'role_id',
      'role_name',
      'since',
      'until',
      'scope',
      'decision_maker',
      'circle_admin',
      'time_spent_assignation',
    ],
    [
      'm-alice',
      'Alice Martin',
      'alice@skreo.net',
      'c-root',
      'Acme',
      'r-root-lead',
      'Leader de Cercle',
      '2024-01-15',
      '',
      '',
      'true',
      'true',
      '',
    ],
    [
      'm-alice',
      'Alice Martin',
      'alice@skreo.net',
      'c-product',
      'Product',
      'r-product-design',
      'Designer',
      '2024-02-01',
      '2025-01-01',
      'Mobile app',
      'true',
      'false',
      '',
    ],
    [
      'm-bob',
      'Bob Durand',
      'bob@skreo.net',
      'c-product',
      'Product',
      'r-product-design',
      'Designer',
      '2024-03-01',
      '',
      'Website, "v2"',
      'true',
      'false',
      '',
    ],
    [
      'm-bob',
      'Bob Durand',
      'bob@skreo.net',
      'c-product',
      'Product',
      'r-product-lead',
      'Leader de Cercle',
      '2024-03-01',
      '',
      '',
      'true',
      'true',
      '',
    ],
    [
      'm-chloe',
      'Chloé Petit',
      'chloe@skreo.net',
      'c-product',
      'Product',
      '',
      '',
      '2024-04-01',
      '',
      '',
      'false',
      'false',
      '',
    ],
    [
      'm-chloe',
      'Chloé Petit',
      'chloe@skreo.net',
      'c-sales',
      'Sales',
      'r-sales-lead',
      'Leader de Cercle',
      '2024-04-01',
      '',
      '',
      'true',
      'true',
      '',
    ],
  ],
  policies: [
    [
      'circle_id',
      'circle_name',
      'role_id',
      'role_name',
      'domain',
      'policy',
      'description',
    ],
    [
      'c-root',
      'Acme',
      '',
      '',
      'Brand',
      'Logo usage',
      'Ask before using the logo.\n• On the website\n• On printed documents\nSee https://example.com/brand, please.',
    ],
    [
      'c-product',
      'Product',
      'r-product-design',
      'Designer',
      '',
      'Design reviews',
      'Every screen is reviewed.',
    ],
  ],
  documents: [
    [
      'circle_id',
      'circle_name',
      'role_id',
      'role_name',
      'member_display_name',
      'member_email',
      'title',
      'description',
      'type',
      'status',
      'privacy',
      'published_at',
      'next_review_at',
      'attachments',
    ],
  ],
} satisfies Partial<Record<TableName, string[][]>>

const itemsColumns = [
  'circle_id',
  'circle_name',
  'role_id',
  'role_name',
  'status',
  'recurrence',
  'last_check_date',
  'assignees',
  'title',
  'description',
  'links',
]

export const itemsCells = {
  checklists: [
    itemsColumns,
    [
      'c-product',
      'Product',
      'r-product-design',
      'Designer',
      'ACTIVE',
      'WEEKLY',
      '2026-01-05',
      'Alice Martin\nBob Durand',
      'Update the design system',
      '',
      '',
    ],
    [
      'c-product',
      'Product',
      'r-product-design',
      'Designer',
      'ACTIVE',
      'EVERY_2_MONTHS',
      '',
      'Bob Durand',
      'Run user tests',
      'With five users',
      '',
    ],
    [
      'c-product',
      'Product',
      '',
      '',
      'ARCHIVED',
      'DAILY',
      '2025-06-01',
      '',
      'Old item',
      '',
      '',
    ],
    [
      'c-root',
      'Acme',
      '',
      '',
      'ACTIVE',
      'MONTHLY',
      '',
      '',
      'Review the budget',
      '',
      '',
    ],
  ],
  metrics: [
    itemsColumns,
    [
      'c-product',
      'Product',
      'r-product-dev',
      'Developer',
      'ACTIVE',
      'EVERY_FULL_MOON',
      '2026-01-05',
      'Chloé Petit',
      'Active users',
      'Counted on the last day',
      '',
    ],
  ],
} satisfies Partial<Record<TableName, string[][]>>

// Excel file with one sheet per table, named and typed like those of Talkspirit
export function createWorkbook(tables: Record<string, string[][]>): Buffer {
  const workbook = xlsx.utils.book_new()
  for (const [name, cells] of Object.entries(tables)) {
    const sheet = xlsx.utils.aoa_to_sheet(
      cells.map((row, i) => (i === 0 ? row : row.map(toExcelValue))),
      { cellDates: true, dateNF: 'yyyy-mm-dd', UTC: true }
    )
    xlsx.utils.book_append_sheet(
      workbook,
      sheet,
      name[0].toUpperCase() + name.slice(1)
    )
  }
  return xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' })
}

function toExcelValue(value: string) {
  if (value === 'true' || value === 'false') return value === 'true'
  if (/^\d+$/.test(value)) return Number(value)
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return new Date(`${value}T00:00:00Z`)
  return value === '' ? null : value
}

// CSV file as Talkspirit writes it: UTF-8 with a byte order mark
export function createCsv(cells: string[][]): Buffer {
  const text = cells
    .map((row) =>
      row
        .map((value) =>
          /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value
        )
        .join(',')
    )
    .join('\n')
  return Buffer.from(`\uFEFF${text}\n`)
}

// Zip archive of files
export function createZip(files: Record<string, Buffer>): Buffer {
  const archive = xlsx.CFB.utils.cfb_new()
  for (const [name, data] of Object.entries(files)) {
    xlsx.CFB.utils.cfb_add(archive, name, data)
  }
  return xlsx.CFB.write(archive, {
    fileType: 'zip',
    type: 'buffer',
    compression: true,
  })
}
