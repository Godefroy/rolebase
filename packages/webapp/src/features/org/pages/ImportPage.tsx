import BrandModal from '@/common/atoms/BrandModal'
import Loading from '@/common/atoms/Loading'
import { Title } from '@/common/atoms/Title'
import { useAuth } from '@/user/hooks/useAuth'
import {
  Box,
  Button,
  Checkbox,
  FormControl,
  FormLabel,
  Heading,
  Input,
  Text,
  Wrap,
} from '@chakra-ui/react'
import { Crisp } from 'crisp-sdk-web'
import React, { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { ChevronRightIcon, UploadIcon } from 'src/icons'
import { track } from 'src/analytics'
import { nhost } from 'src/nhost'
import { trpc } from 'src/trpc'

enum ImportProviders {
  Talkspirit = 'Talkspirit',
  GlassFrog = 'GlassFrog',
  Maptio = 'Maptio',
  Peerdom = 'Peerdom',
  Excel = 'Excel',
  CSV = 'CSV',
}

const supportedProviders: ImportProviders[] = [ImportProviders.Talkspirit]

enum ImportSteps {
  Provider,
  Upload,
  Loading,
  Success,
  Error,
  Unknown,
}

interface UploadedFile {
  fileId: string
  // Name of the file on the disk of the user
  name: string
}

// Send feature request
function handleSendSupport(text: string, files: UploadedFile[] = []) {
  Crisp.message.sendText(text)
  for (const file of files) {
    Crisp.message.sendFile({
      name: file.name,
      url: `${nhost.storage.baseURL}/files/${file.fileId}`,
      type: 'text/application',
    })
  }
}

export default function ImportPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const { user } = useAuth()
  const fileRef = useRef<HTMLInputElement>(null)

  const [step, setStep] = useState(ImportSteps.Provider)

  const handleBack = () => {
    if (step === ImportSteps.Provider) {
      navigate(-1)
    } else {
      setStep(ImportSteps.Provider)
    }
  }

  // New org if after creation
  const [newOrgId, setNewOrgId] = useState<string | undefined>()

  // Provider selection
  const [showOtherProvider, setShowOtherProvider] = useState(false)
  const [provider, setProvider] = useState('')

  const handleSelectProvider = (p: ImportProviders) => {
    setProvider(p)
    setStep(ImportSteps.Upload)
  }

  const handleSubmitProvider = () => {
    setStep(ImportSteps.Upload)
  }

  // Upload
  const [terms, setTerms] = useState(false)
  // Reason why the selected files can't be imported
  const [fileError, setFileError] = useState<string | undefined>()

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const selectedFiles = Array.from(event.target.files ?? [])
    // Let the same files be selected again after an error
    event.target.value = ''
    if (selectedFiles.length === 0) return
    setFileError(undefined)
    setStep(ImportSteps.Loading)

    // Upload files
    try {
      const { body } = await nhost.storage.uploadFiles({
        'file[]': selectedFiles,
        'metadata[]': selectedFiles.map(() => ({
          name: `users/${user?.id}/org-to-import`,
        })),
      })
      const files: UploadedFile[] = body.processedFiles.map((file, i) => ({
        fileId: file.id,
        name: selectedFiles[i].name,
      }))

      if (!supportedProviders.includes(provider as ImportProviders)) {
        // Provider not supported: send feature request
        handleSendSupport(`Feature request: ${provider} import`, files)
        setStep(ImportSteps.Unknown)
        return
      }

      // Import org
      try {
        const orgId = await trpc.org.importOrg.mutate({
          provider,
          files,
          lang: i18n.language,
        })
        track('org_imported', { provider })
        setNewOrgId(orgId)
        setStep(ImportSteps.Success)
      } catch (error: any) {
        track('org_import_failed', { provider, reason: error?.message })
        handleSendSupport(
          `Error importing org (${provider}): ${error.message}`,
          files
        )
        // The backend tells what is wrong with the files
        if (error?.data?.code === 'BAD_REQUEST') setFileError(error.message)
        setStep(ImportSteps.Error)
      }
    } catch (error: any) {
      handleSendSupport(`Error importing org (${provider}): ${error.message}`)
      setStep(ImportSteps.Error)
    }
  }

  return (
    <BrandModal size="2xl" isOpen onClose={handleBack}>
      <Title>{t('ImportPage.title')}</Title>

      {step === ImportSteps.Provider && (
        <>
          <Heading as="h1" size="md" mb={7}>
            {t('ImportPage.provider.heading')}
          </Heading>

          <Text>{t('ImportPage.provider.text')}</Text>

          <Wrap spacing={3} mt={3}>
            {Object.values(ImportProviders).map((provider) => (
              <Button
                key={provider}
                colorScheme="blue"
                px={7}
                onClick={() => handleSelectProvider(provider)}
              >
                {provider}
                {/* Many users still know Talkspirit by its former name */}
                {provider === ImportProviders.Talkspirit && (
                  <Text as="span" ml={2} fontWeight="normal" opacity={0.8}>
                    {t('ImportPage.provider.formerly', { name: 'Holaspirit' })}
                  </Text>
                )}
              </Button>
            ))}

            <Button
              colorScheme="blue"
              variant="outline"
              px={7}
              onClick={() => setShowOtherProvider((show) => !show)}
            >
              {t('ImportPage.provider.other')}
            </Button>
          </Wrap>

          {showOtherProvider && (
            <>
              <FormControl mt={10}>
                <FormLabel>{t('ImportPage.provider.otherName')}</FormLabel>
                <Input
                  autoFocus
                  value={provider}
                  onChange={(e) => setProvider(e.target.value)}
                />
              </FormControl>

              <Box textAlign="right">
                <Button
                  colorScheme="blue"
                  mt={3}
                  onClick={handleSubmitProvider}
                >
                  {t('ImportPage.provider.otherSubmit')}
                </Button>
              </Box>
            </>
          )}
        </>
      )}

      {step === ImportSteps.Upload && (
        <form>
          <Heading as="h1" size="md" mb={7}>
            {t('ImportPage.upload.heading', { provider })}
          </Heading>

          {provider === ImportProviders.Talkspirit && (
            <Text
              dangerouslySetInnerHTML={{
                __html: t('ImportPage.upload.text-Talkspirit'),
              }}
              mb={5}
              sx={{ a: { textDecoration: 'underline' } }}
            />
          )}

          <Checkbox
            required
            fontWeight="bold"
            isChecked={terms}
            onChange={() => setTerms((t) => !t)}
          >
            {t('ImportPage.upload.terms')}
          </Checkbox>

          <input
            ref={fileRef}
            onChange={handleFileChange}
            type="file"
            multiple
            accept=".xlsx,.zip,.csv,.json"
            style={{ display: 'none' }}
          />

          <Button
            colorScheme="green"
            leftIcon={<UploadIcon />}
            mt={5}
            isDisabled={!terms}
            onClick={() => fileRef?.current?.click()}
          >
            {t('ImportPage.upload.button')}
          </Button>
        </form>
      )}

      {step === ImportSteps.Success && (
        <>
          <Heading as="h1" size="md" mb={7}>
            {t('ImportPage.success.heading')}
          </Heading>

          <Text>{t('ImportPage.success.text')}</Text>

          <Button
            colorScheme="blue"
            mt={5}
            rightIcon={<ChevronRightIcon size="1em" />}
            onClick={() => navigate(`/orgs/${newOrgId}`)}
          >
            {t('ImportPage.success.button')}
          </Button>
        </>
      )}

      {step === ImportSteps.Loading && (
        <>
          <Heading as="h1" size="md" mb={7} display="flex">
            {t('ImportPage.loading.heading')}
            <Loading active size="md" ml={5} />
          </Heading>

          <Text>{t('ImportPage.loading.text')}</Text>
        </>
      )}

      {step === ImportSteps.Error && (
        <>
          <Heading as="h1" size="md" mb={7}>
            {t('ImportPage.error.heading')}
          </Heading>

          {fileError && (
            <>
              <Text mb={3}>{t('ImportPage.error.file')}</Text>
              <Text mb={3} fontSize="sm" color="gray.500">
                {fileError}
              </Text>
            </>
          )}

          <Text>{t('ImportPage.error.text')}</Text>

          {fileError && (
            <Button
              colorScheme="blue"
              mt={5}
              onClick={() => setStep(ImportSteps.Upload)}
            >
              {t('ImportPage.error.retry')}
            </Button>
          )}
        </>
      )}

      {step === ImportSteps.Unknown && (
        <>
          <Heading as="h1" size="md" mb={7}>
            {t('ImportPage.unknown.heading')}
          </Heading>

          <Text>{t('ImportPage.unknown.text')}</Text>
        </>
      )}
    </BrandModal>
  )
}
