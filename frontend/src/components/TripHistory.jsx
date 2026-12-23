
import { useState, useEffect } from 'react'

import {
  History,
  Trash2,
  MapPin,
  Clock,
  Route,
  RefreshCw
} from 'lucide-react'

import {
  fetchTrips,
  fetchTrip,
  removeTrip
} from '../services/trip.api'

export default function TripHistory({
  refreshKey,
  onSelectTrip,
  disabled = false
}) {
  const [trips, setTrips] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [activeId, setActiveId] = useState(null)

  async function loadTrips() {
    setLoading(true)
    setError('')

    try {
      const result = await fetchTrips()
      setTrips(result.trips ?? [])
    } catch (error) {
      setError(
        error.response?.data?.error ||
        'Unable to retrieve trip history.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadTrips()
  }, [refreshKey])

  async function openTrip(tripId) {
    setActiveId(tripId)
    setError('')

    try {
      const result = await fetchTrip(tripId)
      onSelectTrip(result.trip)
    } catch (error) {
      setError(
        error.response?.data?.error ||
        'Unable to retrieve the saved journey.'
      )
    } finally {
      setActiveId(null)
    }
  }

  async function deleteTrip(tripId) {
    const confirmed = window.confirm(
      'Permanently delete this saved trip?'
    )

    if (!confirmed) return

    setActiveId(tripId)
    setError('')

    try {
      await removeTrip(tripId)

      setTrips(previous =>
        previous.filter(trip => trip.id !== tripId)
      )
    } catch (error) {
      setError(
        error.response?.data?.error ||
        'Unable to delete the trip.'
      )
    } finally {
      setActiveId(null)
    }
  }

  const busy = disabled || loading ||
    activeId !== null

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">

      <div className="mb-4 flex items-center justify-between">

        <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-800">
          <History size={20} />
          Trip History
        </h2>

        <button
          type="button"
          onClick={loadTrips}
          disabled={busy}
          aria-label="Refresh trip history"
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 disabled:opacity-50"
        >
          <RefreshCw
            size={18}
            className={loading ? 'animate-spin' : ''}
          />
        </button>

      </div>

      {error && (
        <p role="alert" className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {loading && (
        <p className="text-sm text-slate-500">
          Loading saved journeys...
        </p>
      )}

      {!loading && !error && trips.length === 0 && (
        <p className="text-sm text-slate-500">
          No saved journeys yet.
          Plan a journey and save it to see it here.
        </p>
      )}

      <div className="max-h-96 space-y-3 overflow-y-auto">

        {trips.map(trip => (
          <div
            key={trip.id}
            className="rounded-lg border border-slate-200 p-3"
          >

            <div className="flex items-start justify-between gap-2">

              <div>
                <h3 className="flex items-center gap-2 font-medium text-slate-800">
                  <MapPin size={16} />
                  {trip.destination_name}
                </h3>

                <p className="mt-1 text-xs text-slate-500">
                  {new Date(
                    trip.created_at
                  ).toLocaleString()}
                </p>
              </div>

              <span className="rounded bg-slate-100 px-2 py-1 text-xs uppercase text-slate-600">
                {trip.planning_mode}
              </span>

            </div>

            <div className="mt-3 flex flex-wrap gap-4 text-sm text-slate-600">

              <span className="flex items-center gap-1">
                <Route size={15} />
                {(trip.distance_meters / 1000).toFixed(2)} km
              </span>

              <span className="flex items-center gap-1">
                <Clock size={15} />
                {(trip.duration_seconds / 60).toFixed(1)} min
              </span>

            </div>

            <div className="mt-3 flex gap-2">

              <button
                type="button"
                disabled={busy}
                onClick={() => openTrip(trip.id)}
                className="flex-1 rounded-lg bg-slate-100 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200 disabled:opacity-50"
              >
                View Journey
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => deleteTrip(trip.id)}
                aria-label={`Delete ${trip.destination_name}`}
                className="rounded-lg bg-red-50 px-3 py-2 text-red-600 hover:bg-red-100 disabled:opacity-50"
              >
                <Trash2 size={17} />
              </button>

            </div>

          </div>
        ))}

      </div>

      <p className="mt-4 text-xs text-slate-500">
        History is associated with your anonymous
        browser session. Saved journeys contain
        historical route estimates, not live traffic data.
      </p>

    </section>
  )
}