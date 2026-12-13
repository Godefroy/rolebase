import BrandModal from '@/common/atoms/BrandModal'
import Loading from '@/common/atoms/Loading'
import { Title } from '@/common/atoms/Title'
import { useAuth } from '@/user/hooks/useAuth'
import {
  Button,
  Heading,
  HStack,
  Text,
  useToast,
  VStack,
} from '@chakra-ui/react'
import type { OAuth2LoginResponse } from '@nhost/nhost-js/auth'
import React, { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useSearchParams } from 'react-router'
import { nhost } from 'src/nhost'

// Login and consent page of the OAuth2 provider of Nhost Auth, used by MCP
// clients (Claude, ChatGPT...). Auth redirects here with a request_id once
// the client is validated. Logged out users first see the login page, at
// the same URL.
export default function OAuth2LoginPage() {
  const { t } = useTranslation()
  const toast = useToast()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [params] = useSearchParams()
  const requestId = params.get('request_id')

  const [request, setRequest] = useState<OAuth2LoginResponse>()
  const [error, setError] = useState(false)
  const [isApproving, setIsApproving] = useState(false)

  useEffect(() => {
    if (!requestId) {
      setError(true)
      return
    }
    nhost.auth
      .oauth2LoginGet({ request_id: requestId })
      .then(({ body }) => setRequest(body))
      .catch((error) => {
        console.error(error)
        setError(true)
      })
  }, [requestId])

  const handleApprove = async () => {
    if (!request) return
    setIsApproving(true)
    try {
      const session = await nhost.refreshSession(60).catch(() => null)
      const accessToken = (session ?? nhost.getUserSession())?.accessToken
      const { body } = await nhost.auth.oauth2LoginPost(
        { requestId: request.requestId },
        { headers: { Authorization: `Bearer ${accessToken}` } }
      )
      // Back to the client, with the authorization code
      window.location.href = body.redirectUri
    } catch (error) {
      console.error(error)
      toast({
        title: t('common.error'),
        description: t('common.errorRetry'),
        status: 'error',
      })
      setIsApproving(false)
    }
  }

  const handleCancel = () => navigate('/')

  return (
    <BrandModal size="lg" backButton={false} isOpen onClose={handleCancel}>
      <Title>{t('OAuth2LoginPage.title')}</Title>

      {error ? (
        <VStack spacing={5}>
          <Text>{t('OAuth2LoginPage.error')}</Text>
          <Button variant="outline" onClick={handleCancel}>
            {t('OAuth2LoginPage.back')}
          </Button>
        </VStack>
      ) : !request ? (
        <Loading active center />
      ) : (
        <VStack spacing={5} align="stretch" textAlign="center">
          <Heading as="h1" size="md">
            {t('OAuth2LoginPage.heading', {
              client: getHostname(request.clientId),
            })}
          </Heading>
          <Text>{t('OAuth2LoginPage.description')}</Text>
          <Text fontSize="sm" color="gray.500">
            {t('OAuth2LoginPage.account', { email: user?.email })}
            <br />
            {t('OAuth2LoginPage.redirect', {
              host: getHostname(request.redirectUri),
            })}
          </Text>
          <HStack justify="center" spacing={3}>
            <Button variant="outline" onClick={handleCancel}>
              {t('common.cancel')}
            </Button>
            <Button
              colorScheme="blue"
              isLoading={isApproving}
              onClick={handleApprove}
            >
              {t('OAuth2LoginPage.approve')}
            </Button>
          </HStack>
        </VStack>
      )}
    </BrandModal>
  )
}

// Clients of MCP assistants identify with a URL (Client ID Metadata
// Document): show its host, the domain the user can trust or not
function getHostname(url: string) {
  try {
    return new URL(url).hostname
  } catch {
    return url
  }
}
