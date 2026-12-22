export const GUEST_TOUR_SCOPE = 'guest'

const tourKey = (scope: string) => `calendar.tourSeen.v1.${scope}`

export const readTourSeen = (scope: string) => {
  try {
    return localStorage.getItem(tourKey(scope)) === 'true'
  } catch {
    return false
  }
}

export const writeTourSeen = (scope: string) => {
  try {
    localStorage.setItem(tourKey(scope), 'true')
  } catch {
    return
  }
}
