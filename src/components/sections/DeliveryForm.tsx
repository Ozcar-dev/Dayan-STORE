import type { ReactNode } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { NIGERIAN_STATES } from '@/constants/states'
import type { DetailErrors } from '@/lib/delivery-details'
import type { DeliveryDetails } from '@/types'

interface DeliveryFormProps {
  value: DeliveryDetails
  errors: DetailErrors
  onChange: (patch: Partial<DeliveryDetails>) => void
}

function Field({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string
  label: string
  error?: string
  hint?: string
  children: ReactNode
}) {
  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-1 text-sm font-semibold text-primary">
          {error}
        </p>
      ) : (
        hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>
      )}
    </div>
  )
}

export function DeliveryForm({ value, errors, onChange }: DeliveryFormProps) {
  const invalid = (key: keyof DeliveryDetails) => (errors[key] ? true : undefined)
  const described = (key: keyof DeliveryDetails) =>
    errors[key] ? `delivery-${key}-error` : undefined

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="delivery-name" label="Full name" error={errors.name}>
          <Input
            id="delivery-name"
            value={value.name}
            maxLength={80}
            autoComplete="name"
            aria-invalid={invalid('name')}
            aria-describedby={described('name')}
            onChange={(event) => onChange({ name: event.target.value })}
          />
        </Field>

        <Field
          id="delivery-phone"
          label="Phone number"
          error={errors.phone}
          hint="The courier will call this number."
        >
          <Input
            id="delivery-phone"
            type="tel"
            inputMode="tel"
            value={value.phone}
            maxLength={20}
            autoComplete="tel"
            aria-invalid={invalid('phone')}
            aria-describedby={described('phone')}
            onChange={(event) => onChange({ phone: event.target.value })}
          />
        </Field>
      </div>

      <Field
        id="delivery-address"
        label="Delivery address"
        error={errors.address}
        hint="House number, street and a landmark if you can."
      >
        <Textarea
          id="delivery-address"
          value={value.address}
          maxLength={300}
          autoComplete="street-address"
          aria-invalid={invalid('address')}
          aria-describedby={described('address')}
          className="min-h-24"
          onChange={(event) => onChange({ address: event.target.value })}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="delivery-city" label="City or area" error={errors.city}>
          <Input
            id="delivery-city"
            value={value.city}
            maxLength={80}
            autoComplete="address-level2"
            aria-invalid={invalid('city')}
            aria-describedby={described('city')}
            onChange={(event) => onChange({ city: event.target.value })}
          />
        </Field>

        <Field id="delivery-state" label="State" error={errors.state}>
          <Select
            id="delivery-state"
            value={value.state}
            autoComplete="address-level1"
            aria-invalid={invalid('state')}
            aria-describedby={described('state')}
            onChange={(event) => onChange({ state: event.target.value })}
          >
            <option value="">Choose your state</option>
            {NIGERIAN_STATES.map((state) => (
              <option key={state} value={state}>
                {state}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <Field
        id="delivery-note"
        label="Delivery note (optional)"
        error={errors.note}
        hint="Anything the courier should know."
      >
        <Textarea
          id="delivery-note"
          value={value.note}
          maxLength={300}
          aria-invalid={invalid('note')}
          aria-describedby={described('note')}
          className="min-h-20"
          onChange={(event) => onChange({ note: event.target.value })}
        />
      </Field>
    </div>
  )
}