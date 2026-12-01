import { NIGERIAN_STATES } from '@/constants/states'
import type { DeliveryDetails } from '@/types'

const KEY = 'dayan-delivery'

export const EMPTY_DETAILS: DeliveryDetails = {
  name: '',
  phone: '',
  address: '',
  city: '',
  state: '',
  note: '',
}

export type DetailErrors = Partial<Record<keyof DeliveryDetails, string>>

export function normalizePhone(phone: string) {
  const trimmed = phone.trim()
  const digits = trimmed.replace(/\D/g, '')
  return trimmed.startsWith('+') ? `+${digits}` : digits
}

export function whatsappDigits(phone: string) {
  const digits = phone.replace(/\D/g, '')

  if (digits.startsWith('0') && digits.length === 11) {
    return `234${digits.slice(1)}`
  }

  return digits
}

export function cleanDetails(details: DeliveryDetails): DeliveryDetails {
  const tidy = (text: string) => text.replace(/\s+/g, ' ').trim()

  return {
    name: tidy(details.name),
    phone: normalizePhone(details.phone),
    address: tidy(details.address),
    city: tidy(details.city),
    state: details.state.trim(),
    note: tidy(details.note),
  }
}

export function validateDetails(details: DeliveryDetails): DetailErrors {
  const clean = cleanDetails(details)
  const errors: DetailErrors = {}
  const digits = clean.phone.replace(/\D/g, '')

  if (clean.name.length < 2) errors.name = 'Enter your full name.'

  if (digits.length < 10 || digits.length > 15) {
    errors.phone = 'Enter a phone number we can reach, like 08012345678.'
  }

  if (clean.address.length < 5) {
    errors.address = 'Enter your full delivery address.'
  }

  if (clean.city.length < 2) errors.city = 'Enter your city or area.'

  if (!NIGERIAN_STATES.includes(clean.state)) {
    errors.state = 'Choose your state.'
  }

  if (clean.note.length > 300) {
    errors.note = 'Keep the note under 300 characters.'
  }

  return errors
}

export function readDetails(): DeliveryDetails {
  try {
    const raw = localStorage.getItem(KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : null

    if (parsed && typeof parsed === 'object') {
      const value = parsed as Record<string, unknown>
      const pick = (field: keyof DeliveryDetails) =>
        typeof value[field] === 'string' ? (value[field] as string) : ''

      return {
        name: pick('name'),
        phone: pick('phone'),
        address: pick('address'),
        city: pick('city'),
        state: pick('state'),
        note: '',
      }
    }
  } catch {
    // Fall through to the empty form.
  }

  return EMPTY_DETAILS
}

export function saveDetails(details: DeliveryDetails) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...details, note: '' }))
  } catch {
    // Storage can be blocked. The form just starts empty next time.
  }
}