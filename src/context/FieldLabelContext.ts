import { createContext, use } from 'react'

export const FieldLabelContext = createContext<string | undefined>(undefined)

export const useFieldLabel = () => use(FieldLabelContext)
