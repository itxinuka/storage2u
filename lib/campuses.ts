/** Public campus list. `full` means the campus is shown but cannot be booked. */

export type CampusId =
  | "mun"
  | "cna"
  | "dal"
  | "stfx"
  | "acadia"
  | "kings"
  | "unb"
  | "mta"

export type Campus = {
  id: CampusId
  short: string
  name: string
  city: string
  region: string
  logo: string
  w: number
  h: number
  full: boolean
  /** Storage bookings store the university display name. */
  storageName: string
  /** Move-in flow university id, when this campus has distance-quoting pins. */
  moveInUniversityId: "memorial" | "cna" | "dalhousie" | "stfx" | null
}

export const CAMPUSES: Campus[] = [
  {
    id: "mun",
    short: "MUN",
    name: "Memorial University",
    city: "St. John's, NL",
    region: "Newfoundland and Labrador",
    logo: "/design/img/logos/mun.webp",
    w: 107,
    h: 64,
    full: false,
    storageName: "Memorial University",
    moveInUniversityId: "memorial",
  },
  {
    id: "cna",
    short: "CNA",
    name: "College of the North Atlantic",
    city: "Newfoundland and Labrador",
    region: "Newfoundland and Labrador",
    logo: "/design/img/logos/cna.webp",
    w: 127,
    h: 62,
    full: false,
    storageName: "College of the North Atlantic",
    moveInUniversityId: "cna",
  },
  {
    id: "dal",
    short: "Dal",
    name: "Dalhousie University",
    city: "Halifax, NS",
    region: "Nova Scotia",
    logo: "/design/img/logos/dal.webp",
    w: 110,
    h: 78,
    full: true,
    storageName: "Dalhousie University",
    moveInUniversityId: "dalhousie",
  },
  {
    id: "stfx",
    short: "StFX",
    name: "St. Francis Xavier University",
    city: "Antigonish, NS",
    region: "Nova Scotia",
    logo: "/design/img/logos/stfx.webp",
    w: 108,
    h: 86,
    full: true,
    storageName: "St. Francis Xavier University",
    moveInUniversityId: "stfx",
  },
  {
    id: "acadia",
    short: "Acadia",
    name: "Acadia University",
    city: "Wolfville, NS",
    region: "Nova Scotia",
    logo: "/design/img/logos/acadia.webp",
    w: 78,
    h: 84,
    full: true,
    storageName: "Acadia University",
    moveInUniversityId: null,
  },
  {
    id: "kings",
    short: "King's",
    name: "University of King's College",
    city: "Halifax, NS",
    region: "Nova Scotia",
    logo: "/design/img/logos/kings.webp",
    w: 167,
    h: 68,
    full: true,
    storageName: "University of King's College",
    moveInUniversityId: null,
  },
  {
    id: "unb",
    short: "UNB",
    name: "University of New Brunswick",
    city: "Fredericton, NB",
    region: "New Brunswick",
    logo: "/design/img/logos/unb.webp",
    w: 158,
    h: 62,
    full: true,
    storageName: "University of New Brunswick",
    moveInUniversityId: null,
  },
  {
    id: "mta",
    short: "Mt. A",
    name: "Mount Allison University",
    city: "Sackville, NB",
    region: "New Brunswick",
    logo: "/design/img/logos/mta.webp",
    w: 217,
    h: 48,
    full: true,
    storageName: "Mount Allison University",
    moveInUniversityId: null,
  },
]

export const CAMPUS_REGIONS = [
  ...new Set(CAMPUSES.map((campus) => campus.region)),
]

export const OPEN_CAMPUSES = CAMPUSES.filter((campus) => !campus.full)

export const FULLY_BOOKED_MESSAGE =
  "That campus is fully booked right now. Memorial and CNA are open."

export function getCampusById(id: string | null | undefined): Campus | null {
  if (!id) return null
  return CAMPUSES.find((campus) => campus.id === id) ?? null
}

export function isCampusId(id: string): id is CampusId {
  return CAMPUSES.some((campus) => campus.id === id)
}

export function isBookableCampusId(id: string | null | undefined): boolean {
  const campus = getCampusById(id)
  return Boolean(campus && !campus.full)
}

function normalizeCampusKey(value: string): string {
  return value.trim().toLowerCase()
}

export function campusFromStorageUniversity(
  university: string
): Campus | null {
  const key = normalizeCampusKey(university)
  if (!key) return null
  return (
    CAMPUSES.find(
      (campus) =>
        normalizeCampusKey(campus.storageName) === key ||
        normalizeCampusKey(campus.name) === key ||
        normalizeCampusKey(campus.short) === key ||
        campus.id === key
    ) ?? null
  )
}

export function isBookableStorageUniversity(university: string): boolean {
  const campus = campusFromStorageUniversity(university)
  return Boolean(campus && !campus.full)
}

export function campusFromMoveInUniversityId(
  universityId: string
): Campus | null {
  const key = universityId.trim().toLowerCase()
  if (!key) return null
  return (
    CAMPUSES.find((campus) => campus.moveInUniversityId === key) ??
    getCampusById(key)
  )
}

export function isBookableMoveInUniversityId(universityId: string): boolean {
  const campus = campusFromMoveInUniversityId(universityId)
  return Boolean(campus && !campus.full && campus.moveInUniversityId)
}

export function bookableMoveInUniversityIds(): string[] {
  return OPEN_CAMPUSES.flatMap((campus) =>
    campus.moveInUniversityId ? [campus.moveInUniversityId] : []
  )
}

export function openCampusNames(): string {
  const names = OPEN_CAMPUSES.map((campus) => campus.name)
  if (names.length === 0) return ""
  if (names.length === 1) return names[0]
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`.replace(
    "College",
    "the College"
  )
}
