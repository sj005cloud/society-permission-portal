import { describe, expect, it } from 'vitest'
import { hostelsForGender } from './hostels'

describe('hostelsForGender', () => {
  it('scopes hostels by gender and unions them for other', () => {
    expect(hostelsForGender(null)).toEqual([])
    expect(hostelsForGender('male')).toContain('Agira')
    expect(hostelsForGender('male')).not.toContain('Vasudha')
    expect(hostelsForGender('female')).toContain('Vasudha')
    const other = hostelsForGender('other')
    expect(other).toContain('Agira')
    expect(other).toContain('Pavani')
    expect(other.filter((h) => h === 'Day-Scholar')).toHaveLength(1)
  })
})
