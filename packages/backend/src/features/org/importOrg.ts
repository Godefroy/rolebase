import { TRPCError } from '@trpc/server'
import axios from 'axios'
import * as yup from 'yup'
import { locales } from '../../i18n'
import { authedProcedure } from '../../trpc/authedProcedure'
import { nhost } from '../../utils/nhost'
import { importers } from './import'

const MAX_FILES = 10

/* Import a new organization from the files of an export */

export default authedProcedure
  .input(
    yup.object().shape({
      provider: yup.mixed().oneOf(Object.keys(importers)).required(),
      files: yup
        .array()
        .of(
          yup.object().shape({
            fileId: yup.string().uuid().required(),
            // Name of the file on the disk of the user
            name: yup.string().required(),
          })
        )
        .max(MAX_FILES),
      // Former input, still sent by webapps loaded before several files were
      // accepted
      fileId: yup.string().uuid(),
      // Language of the texts added by the import
      lang: yup.string(),
    })
  )
  .mutation(async (opts): Promise<string> => {
    const { provider, fileId } = opts.input
    const inputFiles =
      opts.input.files ?? (fileId ? [{ fileId, name: '' }] : [])
    if (inputFiles.length === 0) {
      throw new TRPCError({ code: 'BAD_REQUEST', message: 'No file' })
    }

    // Get files from storage
    const files = await Promise.all(
      inputFiles.map(async ({ fileId, name }) => {
        const fileUrl = `${nhost.storage.baseURL}/files/${fileId}`
        const result = await axios
          .get(fileUrl, { responseType: 'arraybuffer' })
          .catch(() => {
            throw new TRPCError({
              code: 'BAD_REQUEST',
              message: `Error downloading file ${fileUrl}`,
            })
          })
        return { name, data: Buffer.from(result.data) }
      })
    )

    // Run importer
    const importerFactory = importers[provider as keyof typeof importers]
    if (!importerFactory) {
      throw new TRPCError({ code: 'BAD_REQUEST', message: 'Unknown provider' })
    }
    const lang =
      Object.keys(locales).find((l) => opts.input.lang?.startsWith(l)) ?? 'en'
    const importer = importerFactory(opts.ctx.userId!)
    const orgId = await importer.importFiles(files, lang)

    return orgId
  })
