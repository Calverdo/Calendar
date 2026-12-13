import { createContext, use } from 'react'

export type SlotLabel = (day: string, time: string) => string

export const SlotLabelContext = createContext<SlotLabel | null>(null)

export const useSlotLabel = () => use(SlotLabelContext)
