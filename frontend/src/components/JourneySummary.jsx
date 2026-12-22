
/**
 * @file JourneySummary.jsx
 * @description Displays route metrics, resolved stops,
 * constraint evaluation and planning assumptions.
 */

import {
    Route,
    Clock,
    MapPin,
    AlertTriangle
  } from 'lucide-react'
  
  export default function JourneySummary({ journey }) {
  
    const route = journey?.route
    const evaluation = journey?.evaluation
  
    const stops =
      journey?.stops ??
      journey?.waypoints ??
      []
  
    const conflict =
      journey?.status === 'constraint_conflict'
  
    return (
  
      <div className="p-5">
  
        <div className="grid grid-cols-3 divide-x divide-slate-200">
  
          <div className="text-center">
            <Route className="mx-auto mb-2 text-blue-600" />
            <p className="text-sm text-slate-500">
              Distance
            </p>
            <p className="font-bold">
              {route ? route.distanceKm.toFixed(2) : '--'} km
            </p>
          </div>
  
          <div className="text-center">
            <Clock className="mx-auto mb-2 text-blue-600" />
            <p className="text-sm text-slate-500">
              Travel time
            </p>
            <p className="font-bold">
              {route ? route.durationMinutes.toFixed(1) : '--'} min
            </p>
          </div>
  
          <div className="text-center">
            <MapPin className="mx-auto mb-2 text-blue-600" />
            <p className="text-sm text-slate-500">
              Stops
            </p>
            <p className="font-bold">
              {route ? stops.length : '--'}
            </p>
          </div>
  
        </div>
  
        {route && (
  
          <div className="border-t border-slate-200 mt-5 pt-5">
  
            <h3 className="font-bold mb-3">
              Journey itinerary
            </h3>
  
            <div className="space-y-3">
  
              <p className="text-sm">
                <span className="font-semibold">
                  Start:
                </span> Starting location
              </p>
  
              {stops.map((stop, index) => (
  
                <div
                  key={index}
                  className="bg-slate-50 rounded-lg p-3"
                >
  
                  <p className="font-medium">
                    {index + 1}. {
                      stop.location?.name ||
                      stop.name ||
                      stop.location?.address ||
                      stop.address
                    }
                  </p>
  
                  {stop.durationMinutes != null && (
  
                    <p className="text-sm text-slate-500">
  
                      {stop.durationMinutes} min · {
                        stop.required
                          ? 'Required'
                          : 'Optional'
                      } · {
                        stop.durationSource === 'user_specified'
                          ? 'User specified'
                          : 'Estimated'
                      }
  
                    </p>
                  )}
  
                </div>
              ))}
  
              <p className="text-sm">
                <span className="font-semibold">
                  Destination:
                </span> {
                  journey.destination?.name ||
                  journey.destination?.address
                }
              </p>
  
            </div>
  
          </div>
        )}
  
        {evaluation && (
  
          <div className={`mt-5 rounded-lg p-4 ${
            conflict
              ? 'bg-red-50 text-red-800'
              : evaluation.status === 'warning'
                ? 'bg-amber-50 text-amber-800'
                : 'bg-green-50 text-green-800'
          }`}>
  
            <h3 className="font-bold flex items-center gap-2">
  
              {conflict && <AlertTriangle size={18} />}
  
              {
                conflict
                  ? 'Time constraint conflict'
                  : evaluation.status === 'warning'
                    ? 'Time constraint warning'
                    : 'Journey evaluation'
              }
  
            </h3>
  
            <div className="text-sm space-y-1 mt-3">
  
              <p>
                Driving: {evaluation.travelMinutes.toFixed(1)} min
              </p>
  
              <p>
                Stops: {evaluation.stopMinutes} min
              </p>
  
              <p className="font-bold">
                Total: {evaluation.totalMinutes.toFixed(1)} min
              </p>
  
              {evaluation.maxTotalMinutes != null && (
                <p>
                  Time limit: {evaluation.maxTotalMinutes} min
                </p>
              )}
  
              {evaluation.overrunMinutes > 0 && (
                <p className="font-bold">
                  Exceeds limit by {
                    evaluation.overrunMinutes.toFixed(1)
                  } min
                </p>
              )}
  
              <p className="mt-2">
                {evaluation.message}
              </p>
  
            </div>
  
            {evaluation.suggestions?.length > 0 && (
  
              <div className="mt-4 border-t border-current/20 pt-3">
  
                <p className="font-semibold">
                  Suggested changes
                </p>
  
                {evaluation.suggestions.map(
                  (suggestion, index) => (
  
                    <p key={index} className="text-sm mt-2">
  
                      {suggestion.action === 'remove_optional_stop'
                        ? `Consider removing ${suggestion.stopName}.`
                        : `Consider extending the time limit to ${suggestion.suggestedLimitMinutes} minutes.`
                      }
  
                    </p>
                  )
                )}
  
                <p className="text-xs mt-3">
                  No changes have been applied.
                  Revise your request to confirm a change.
                </p>
  
              </div>
            )}
  
          </div>
        )}
  
        {route && (
  
          <p className="text-xs text-slate-500 mt-4">
            Route and stop durations are estimates.
            Arrival times are not guaranteed.
          </p>
        )}
  
        {journey?.metadata?.fallbackUsed && (
  
          <p className="text-xs text-slate-500 mt-2">
            AI planning recovered using an alternative model.
          </p>
        )}
  
      </div>
    )
  }