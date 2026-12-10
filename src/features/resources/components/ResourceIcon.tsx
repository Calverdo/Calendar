import { IconBase } from '../../../components/Icons.tsx'
import type { ResourceIconName } from '../../../domain/resource.ts'

const PATHS: Record<ResourceIconName, string> = {
  room: 'M3 21h18M5 21V4h10v17M15 8h4v13M11 12v1',
  desk: 'M3 9h18M5 9v11M19 9v11M8 9V5h8v4',
  car: 'M5 17H3v-5l2-5h14l2 5v5h-2M7 17h10M7 17a2 2 0 11-4 0M21 17a2 2 0 11-4 0M3 12h18',
  device: 'M4 5h16v11H4zM9 20h6M12 16v4',
  person: 'M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M16 7a4 4 0 11-8 0 4 4 0 018 0z',
  sport: 'M12 3a9 9 0 100 18 9 9 0 000-18zM3.5 9.5c5 1 12 1 17 0M3.5 14.5c5-1 12-1 17 0M12 3v18',
  tool: 'M14.5 6.5a4 4 0 005 5L13 18l-3 3-4-4 3-3 6.5-6.5a4 4 0 01-1-1z',
  other: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
}

export function ResourceIcon({ name, size = 16 }: { name: ResourceIconName; size?: number }) {
  return <IconBase size={size} strokeWidth={2.5} path={PATHS[name]} />
}
