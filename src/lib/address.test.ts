import { describe, expect, it } from 'vitest'
import { shortAddress } from '@/lib/address'

describe('shortAddress', () => {
  it('keeps the address and drops everything from the first comma', () => {
    expect(shortAddress('Cl 72 #24-30,  entrada del colegio, piso 2')).toBe('Cl 72 #24-30')
    expect(shortAddress('Parque La Serena')).toBe('Parque La Serena')
  })
})
