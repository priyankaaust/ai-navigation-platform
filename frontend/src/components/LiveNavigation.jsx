/**
 * @file LiveNavigation.jsx
 * @description Displays tracking controls, remaining
 * journey estimates and route deviation information.
 */

import { Navigation, LocateFixed } from 'lucide-react'

export default function LiveNavigation({
  live,
  journey,
  disabled
}) {

  const canStart =
    journey?.status === 'success' &&
    journey?.route &&
    !journey?.savedTripId &&
    !disabled

  return (

    <div className="border-t border-slate-200 p-5">

      <h3 className="font-bold flex items-center gap-2 mb-3">
        <Navigation size={20} />
        Live navigation
      </h3>

      {!live.active ? (

        <button
          disabled={!canStart}
          onClick={() => live.start(journey)}
          className="w-full bg-green-600 text-white rounded-lg p-3 font-semibold disabled:opacity-50"
        >
          Start live navigation
        </button>

      ) : (

        <button
          onClick={() => live.stop()}
          className="w-full bg-red-600 text-white rounded-lg p-3 font-semibold"
        >
          Stop live navigation
        </button>

      )}

      {live.message && (

        <p role="status" className="mt-3 text-sm">
          {live.message}
        </p>

      )}

      {live.active && (

        <div className="mt-4 space-y-3">

          {live.simulationEnabled && (

          <div className="bg-amber-100 text-amber-800
                          rounded-lg p-3 text-sm font-semibold">

            GPS SIMULATION MODE — Not actual GPS tracking

          </div>

          )}

          <div className="flex items-center gap-2 text-green-700">
            <LocateFixed size={18} />
            Live tracking enabled
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm">

            <div className="bg-slate-50 p-3 rounded-lg">
              Remaining distance
              <p className="text-lg font-bold">
                {live.remainingDistance?.toFixed(2) ?? '--'} km
              </p>
            </div>

            <div className="bg-slate-50 p-3 rounded-lg">
              Estimated drive remaining
              <p className="text-lg font-bold">
                {live.remainingDriving?.toFixed(1) ?? '--'} min
              </p>
            </div>

            <div className="bg-slate-50 p-3 rounded-lg">
              Route deviation
              <p className="font-bold">
                {live.deviationMeters?.toFixed(0) ?? '--'} m
              </p>
            </div>

            <div className="bg-slate-50 p-3 rounded-lg">
              Route recalculations
              <p className="font-bold">
                {live.rerouteCount}
              </p>
            </div>

          </div>

          {!live.gpsEstimateAvailable && !live.rerouting && (

          <div className="bg-blue-50 rounded-lg p-3">

            <h4 className="font-semibold text-blue-800 mb-2">
              Latest calculated route estimate
            </h4>

            <div className="grid grid-cols-2 gap-3">

              <div>

                <p className="text-sm text-slate-600">
                  Route distance
                </p>

                <p className="font-bold">
                  {live.providerDistanceKm?.toFixed(2) ?? '--'} km
                </p>

              </div>

              <div>

                <p className="text-sm text-slate-600">
                  Estimated driving time
                </p>

                <p className="font-bold">
                  {live.providerDurationMinutes?.toFixed(1) ?? '--'} min
                </p>

              </div>

            </div>

            <p className="text-xs text-slate-600 mt-3">

              Latest provider-calculated route estimate.
              GPS-based progress is temporarily unavailable.

            </p>

          </div>

          )}

          <p className="font-semibold text-sm">
            Remaining stops: {live.remainingStops.length}
          </p>

          {live.remainingStops.map((stop, index) => (

            <p key={index} className="text-sm">
              {index + 1}. {stop.location.name || stop.location.address}
            </p>

          ))}

          {live.remainingStops.length > 0 && (

            <button
              disabled={!live.nearNext || live.rerouting}
              onClick={live.markNextStopVisited}
              className="w-full border border-green-600 text-green-700 rounded-lg p-2 disabled:opacity-50"
            >
              Confirm next stop visited
            </button>

          )}

          {live.remainingStops.length === 0 && live.nearNext && (

            <p className="bg-green-50 text-green-800 p-3 rounded-lg">
              You appear to be near your destination.
            </p>

          )}

          {live.remainingTotal !== null && (

            <p className="text-sm font-semibold">
              Estimated total remaining:
              {' '}
              {live.remainingTotal.toFixed(1)} min
            </p>

          )}

          {live.remainingLimit !== null && (

            <div className="bg-slate-100 p-3 rounded-lg text-sm">

              <p>
                Estimated time budget remaining:
                {' '}
                {live.remainingLimit.toFixed(1)} min
              </p>

              {(
                live.remainingLimit < 0 ||
                (
                  live.remainingTotal !== null &&
                  live.remainingTotal > live.remainingLimit
                )
              ) && (

                <p className="text-red-700 font-semibold mt-2">
                  Warning: Your journey may exceed its time limit.
                </p>

              )}

            </div>

          )}

          {live.unknownStopDuration && (

            <p className="text-xs text-slate-500">
              Some stop durations are unknown.
            </p>

          )}

          <p className="text-xs text-slate-500">
            Prototype estimates update with GPS readings.
            No live traffic or guaranteed arrival times.
            Operate controls only while stationary.
          </p>

        </div>

      )}

    </div>
  )
}