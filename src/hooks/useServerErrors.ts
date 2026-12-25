import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { ApiError } from '@/services/http'

/** Copies server-side validation errors (camelCase keys) onto react-hook-form fields. Returns the general message. */
export function applyServerErrors<T extends FieldValues>(err: unknown, setError: UseFormSetError<T>, fields: readonly Path<T>[]): string | null {
  if (!(err instanceof ApiError)) return err instanceof Error ? err.message : 'Something went wrong.'
  let unmatched = false
  for (const [key, messages] of Object.entries(err.fieldErrors)) {
    const field = fields.find((f) => f.toLowerCase() === key.toLowerCase())
    if (field) setError(field, { type: 'server', message: messages[0] })
    else unmatched = true
  }
  return Object.keys(err.fieldErrors).length === 0 || unmatched ? err.message : null
}
