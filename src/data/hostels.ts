// Same hostel lists as src/routes/profile.tsx.
const MALE_HOSTELS = [
  'Agira',
  'Amritam',
  'Prithvi',
  'Neeram',
  'Vyan',
  'Tejas',
  'Ambaram',
  'Viyat',
  'Anantam',
  'Vyom',
  'FRF/G',
  'Day-Scholar',
]

const FEMALE_HOSTELS = [
  'Vasudha',
  'Vashudha',
  'Ira',
  'Ananta',
  'Dhriti',
  'Vahni',
  'Pavani',
  'Day-Scholar',
]

export type SignupGender = 'male' | 'female' | 'other'

export function hostelsForGender(gender: SignupGender | null): string[] {
  if (gender === 'male') return MALE_HOSTELS
  if (gender === 'female') return FEMALE_HOSTELS
  // "Other" gets every established hostel, without duplicating Day-Scholar.
  if (gender === 'other')
    return [...new Set([...MALE_HOSTELS, ...FEMALE_HOSTELS])]
  return []
}
