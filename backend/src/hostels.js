// Hostel options by gender. Keep in step with src/data/hostels.ts in the frontend.
export const MALE_HOSTELS = ['Agira', 'Amritam', 'Prithvi', 'Neeram', 'Vyan', 'Tejas', 'Ambaram', 'Viyat', 'Anantam', 'Vyom', 'FRF/G', 'Day-Scholar']
export const FEMALE_HOSTELS = ['Vasudha', 'Vashudha', 'Ira', 'Ananta', 'Dhriti', 'Vahni', 'Pavani', 'Day-Scholar']

export function hostelsForGender(gender) {
  if (gender === 'male') return MALE_HOSTELS
  if (gender === 'female') return FEMALE_HOSTELS
  if (gender === 'other') return [...new Set([...MALE_HOSTELS, ...FEMALE_HOSTELS])]
  return []
}
