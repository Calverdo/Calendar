import { useMemo } from 'react'
import { useI18n } from '../i18n/index.ts'
import { usesFormatOf } from '../utils/dateInput.ts'

const hasTouchPicker = () => window.matchMedia('(pointer: coarse)').matches

export function useNativeDateFields() {
  const { locale } = useI18n().format
  return useMemo(() => hasTouchPicker() || usesFormatOf(locale, navigator.language), [locale])
}
