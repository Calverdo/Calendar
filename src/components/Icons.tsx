type IconProps = {
  size?: number
}

export function IconBase({ size = 22, path, strokeWidth = 3 }: IconProps & { path: string; strokeWidth?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={path} />
    </svg>
  )
}

export const ChevronLeftIcon = (props: IconProps) => <IconBase {...props} path="M15 18l-6-6 6-6" />

export const ChevronRightIcon = (props: IconProps) => <IconBase {...props} path="M9 18l6-6-6-6" />

export const ChevronDownIcon = (props: IconProps) => <IconBase {...props} path="M6 9l6 6 6-6" />

export const TeamIcon = (props: IconProps) => (
  <IconBase
    {...props}
    strokeWidth={2.5}
    path="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M13 7a4 4 0 11-8 0 4 4 0 018 0zM22 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"
  />
)

export const PencilIcon = (props: IconProps) => (
  <IconBase {...props} strokeWidth={2.5} path="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" />
)

export const PlusIcon = (props: IconProps) => <IconBase {...props} path="M12 5v14M5 12h14" />

export const CheckIcon = (props: IconProps) => <IconBase {...props} strokeWidth={3} path="M5 12.5l4.5 4.5L19 7.5" />

export const RepeatIcon = (props: IconProps) => (
  <IconBase
    {...props}
    strokeWidth={2.5}
    path="M17 2l4 4-4 4M3 11V9a3 3 0 013-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 01-3 3H3"
  />
)

export const SettingsIcon = (props: IconProps) => (
  <IconBase
    {...props}
    strokeWidth={2}
    path="M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z"
  />
)

export const SearchIcon = (props: IconProps) => (
  <IconBase {...props} strokeWidth={2.5} path="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5.2-5.2" />
)

export const PrinterIcon = (props: IconProps) => (
  <IconBase
    {...props}
    strokeWidth={2}
    path="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v7H6z"
  />
)

export const MenuIcon = (props: IconProps) => <IconBase {...props} strokeWidth={2.5} path="M4 6h16M4 12h16M4 18h16" />

export const FilterIcon = (props: IconProps) => <IconBase {...props} strokeWidth={2.5} path="M4 6h16M7 12h10M10 18h4" />

export const PaperclipIcon = (props: IconProps) => (
  <IconBase
    {...props}
    strokeWidth={2.2}
    path="M21 11.5l-8.6 8.6a5.5 5.5 0 0 1-7.8-7.8l8.6-8.6a3.7 3.7 0 0 1 5.2 5.2l-8.6 8.6a1.8 1.8 0 0 1-2.6-2.6l7.9-7.9"
  />
)

export const ExternalLinkIcon = (props: IconProps) => (
  <IconBase
    {...props}
    strokeWidth={2.5}
    path="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"
  />
)

export const GlobeIcon = (props: IconProps) => (
  <IconBase
    {...props}
    strokeWidth={2.5}
    path="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c2.4 2.5 3.6 5.5 3.6 9s-1.2 6.5-3.6 9M12 3c-2.4 2.5-3.6 5.5-3.6 9s1.2 6.5 3.6 9"
  />
)

export const AwayIcon = (props: IconProps) => (
  <IconBase {...props} strokeWidth={2.5} path="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
)

export const VideoIcon = (props: IconProps) => (
  <IconBase {...props} strokeWidth={2.5} path="M3 7h12v10H3zM15 10.5l6-3.5v10l-6-3.5" />
)

export const MapPinIcon = (props: IconProps) => (
  <IconBase
    {...props}
    strokeWidth={2.5}
    path="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z"
  />
)

export const ChatIcon = (props: IconProps) => (
  <IconBase {...props} strokeWidth={2.5} path="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.8A8 8 0 1 1 21 12z" />
)

export const BellIcon = (props: IconProps) => (
  <IconBase
    {...props}
    strokeWidth={2.5}
    path="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0"
  />
)

export const KeyboardIcon = (props: IconProps) => (
  <IconBase {...props} strokeWidth={2} path="M3 6h18v12H3zM7 10h.01M11 10h.01M15 10h.01M7 14h10" />
)

export const CompassIcon = (props: IconProps) => (
  <IconBase {...props} strokeWidth={2} path="M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM15.5 8.5l-2 5-5 2 2-5z" />
)

export const CopyIcon = (props: IconProps) => <IconBase {...props} strokeWidth={2} path="M9 9h10v10H9zM5 15V5h10" />

export const CloseIcon = (props: IconProps) => <IconBase {...props} strokeWidth={2.5} path="M18 6L6 18M6 6l12 12" />

export const TrashIcon = (props: IconProps) => (
  <IconBase
    {...props}
    strokeWidth={2}
    path="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6M10 11v6M14 11v6"
  />
)

export const ShareIcon = (props: IconProps) => (
  <IconBase
    {...props}
    strokeWidth={2}
    path="M18 8a3 3 0 100-6 3 3 0 000 6zM6 15a3 3 0 100-6 3 3 0 000 6zM18 22a3 3 0 100-6 3 3 0 000 6zM8.6 13.5l6.8 4M15.4 6.5l-6.8 4"
  />
)

export const BookingIcon = (props: IconProps) => (
  <IconBase
    {...props}
    strokeWidth={2}
    path="M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2zM9 16l2 2 4-4"
  />
)

export const SwapIcon = (props: IconProps) => (
  <IconBase {...props} strokeWidth={2} path="M7 4v16M3 8l4-4 4 4M17 20V4M21 16l-4 4-4-4" />
)

export const PollIcon = (props: IconProps) => (
  <IconBase
    {...props}
    strokeWidth={2}
    path="M4 5h16v14H4zM8 9l1.5 1.5L12 8M8 15l1.5 1.5L12 14M14.5 9.5H17M14.5 15.5H17"
  />
)

export const ChartIcon = (props: IconProps) => (
  <IconBase {...props} strokeWidth={2} path="M4 20h16M7 16V10M12 16V5M17 16v-4" />
)

export const CalendarIcon = (props: IconProps) => (
  <IconBase
    {...props}
    strokeWidth={2.5}
    path="M7 3v4M17 3v4M4 10h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"
  />
)

export const CalendarPlusIcon = (props: IconProps) => (
  <IconBase
    {...props}
    strokeWidth={2}
    path="M7 3v4M17 3v4M4 10h16M12 13v5M9.5 15.5h5M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"
  />
)

export const LinkIcon = (props: IconProps) => (
  <IconBase
    {...props}
    strokeWidth={2.5}
    path="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"
  />
)

export const MailIcon = (props: IconProps) => <IconBase {...props} strokeWidth={2.5} path="M4 6h16v12H4zM4 7l8 6 8-6" />

export const PaletteIcon = (props: IconProps) => (
  <IconBase
    {...props}
    strokeWidth={2.5}
    path="M12 3a9 9 0 0 0 0 18c1 0 1.5-.8 1.5-1.5 0-1.2-1-1.5-1-2.5s.8-1.5 1.8-1.5H16a5 5 0 0 0 5-5c0-4-4-7.5-9-7.5zM7.5 11.5h.01M10 7.5h.01M14.5 7.5h.01"
  />
)

export const ChecklistIcon = (props: IconProps) => (
  <IconBase {...props} strokeWidth={2.5} path="M10 6h10M10 12h10M10 18h10M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2" />
)

export const TemplateIcon = (props: IconProps) => (
  <IconBase {...props} strokeWidth={2.5} path="M4 4h16v6H4zM4 14h7v6H4zM15 15h5M15 19h5" />
)

export const UserIcon = (props: IconProps) => (
  <IconBase {...props} strokeWidth={2.5} path="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0" />
)

export const LockIcon = (props: IconProps) => (
  <IconBase {...props} strokeWidth={2.5} path="M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4" />
)

export const DatabaseIcon = (props: IconProps) => (
  <IconBase
    {...props}
    strokeWidth={2.5}
    path="M12 8c4.4 0 8-1.3 8-3s-3.6-3-8-3-8 1.3-8 3 3.6 3 8 3zM4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"
  />
)
