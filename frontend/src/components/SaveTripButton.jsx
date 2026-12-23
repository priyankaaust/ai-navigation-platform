
import { useState, useRef } from 'react'
import { Save, CheckCircle } from 'lucide-react'

import {
  saveJourney
} from '../services/trip.api'

export default function SaveTripButton({
  journey,
  onSaved,
  disabled = false
}) {
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  const idempotencyKey = useRef(null)
  const inFlight = useRef(false)

  const canSave =
    journey?.planId &&
    journey.status === 'success' &&
    journey.evaluation?.feasible !== false &&
    !journey.evaluation?.requiresConfirmation

  async function handleSave() {
    if (!canSave || saved || inFlight.current) {
      return
    }

    inFlight.current = true
    setSaving(true)
    setError('')

    try {
      if (!idempotencyKey.current) {
        idempotencyKey.current =
          crypto.randomUUID()
      }

      await saveJourney(
        journey.planId,
        idempotencyKey.current
      )

      setSaved(true)
      onSaved?.()
    } catch (error) {
      setError(
        error.response?.data?.error ||
        'Unable to save this journey. Please retry.'
      )
    } finally {
      inFlight.current = false
      setSaving(false)
    }
  }

  if (!journey?.planId) {
    return null
  }

  return (
    <div className="space-y-2">

      <button
        type="button"
        onClick={handleSave}
        disabled={
          disabled ||
          !canSave ||
          saving ||
          saved
        }
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-3 font-medium text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {saved
          ? <CheckCircle size={18} />
          : <Save size={18} />
        }

        {saved
          ? 'Trip Saved'
          : saving
            ? 'Saving Journey...'
            : 'Save Trip'
        }
      </button>

      {!canSave && (
        <p className="text-sm text-amber-700">
          Resolve journey constraints before saving.
        </p>
      )}

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      {saved && (
        <p role="status" className="text-sm text-emerald-700">
          Journey saved to your trip history.
        </p>
      )}

    </div>
  )
}