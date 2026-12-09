import { describe, expect, it } from 'vitest'
import i18n from '.'

describe('i18n', () => {
  it('keeps intentionally empty translations empty', () => {
    for (const lng of ['fr', 'en', 'de']) {
      expect(i18n.t('Onboarding.roles.representative.domain', { lng })).toBe('')
    }
  })

  it('falls back to English for an unsupported language', () => {
    expect(i18n.t('common.cancel', { lng: 'es' })).toBe(
      i18n.t('common.cancel', { lng: 'en' })
    )
  })

  it('switches language', async () => {
    await i18n.changeLanguage('fr')
    const fr = i18n.t('common.cancel')
    await i18n.changeLanguage('en')
    expect(i18n.t('common.cancel')).not.toBe(fr)
    expect(i18n.language).toBe('en')
  })
})
