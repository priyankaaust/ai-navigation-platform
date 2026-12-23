
import { useState, useEffect } from 'react'
import TripHistory from './components/TripHistory'

import SaveTripButton from './components/SaveTripButton'

import {
  initializeSession
} from './services/trip.api'

import NavigationMap from './components/NavigationMap'
import JourneySummary from './components/JourneySummary'

import {
  planAIJourney,
  planManualJourney,
  resolveLocation
} from './services/navigation.api'

import {
  Navigation,
  MapPin,
  Sparkles,
  LocateFixed,
  ShieldCheck
} from 'lucide-react'
import useLiveNavigation from './hooks/useLiveNavigation'

import LiveNavigation from './components/LiveNavigation'

function App() {

  const [historyRefreshKey, setHistoryRefreshKey] =
  useState(0)

  const [sessionReady, setSessionReady] =
  useState(false)

  const [sessionError, setSessionError] =
  useState('')

  useEffect(() => {
    let active = true
  
    initializeSession()
      .then(() => {
        if (active) {
          setSessionReady(true)
        }
      })
      .catch(() => {
        if (active) {
          setSessionError(
            'Unable to initialize session. Refresh the page to retry.'
          )
        }
      })
  
    return () => {
      active = false
    }
  }, [])


  const [request, setRequest] = useState('')
  const [location, setLocation] = useState(null)
  const [startAddress, setStartAddress] = useState('')
  const [destination, setDestination] = useState('')
  const [waypoints, setWaypoints] = useState('')

  const [mode, setMode] = useState('ai')
  const [status, setStatus] = useState('')
  const [locating, setLocating] = useState(false)
  const [loading, setLoading] = useState(false)

  const [journey, setJourney] = useState(null)
  const live = useLiveNavigation()
  const [clarification, setClarification] = useState(null)

  const [confirmedLocations, setConfirmedLocations] =
    useState({})

  function resetPlanning() {

    setJourney(null)
    setClarification(null)
    setConfirmedLocations({})
    setStatus('')
  }

  function changeMode(nextMode) {

    resetPlanning()
    setMode(nextMode)
  }

  function getLocation() {

    if (!navigator.geolocation) {

      setStatus(
        'Geolocation is not supported. Enter a starting address.'
      )

      return
    }

    resetPlanning()

    setLocating(true)
    setStatus('Requesting location permission...')

    navigator.geolocation.getCurrentPosition(

      position => {

        setLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude
        })

        setStartAddress('')
        setStatus('Location acquired successfully.')
        setLocating(false)
      },

      error => {

        setLocation(null)

        setStatus(
          error.code === 1
            ? 'Location permission denied. Enter a starting address.'
            : 'Unable to acquire location. Enter a starting address.'
        )

        setLocating(false)
      },

      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    )
  }

  function handleError(error) {

    setStatus(
      error.response?.data?.error ||
      'Unable to complete the request. Please try again.'
    )
  }

  async function findStartingLocation(
    confirmedPlaceId = null
  ) {

    if (!startAddress.trim()) return

    setLoading(true)
    setStatus('Resolving starting address...')

    try {

      const result = await resolveLocation(
        startAddress,
        null,
        confirmedPlaceId
      )

      if (result.status === 'resolved') {

        setLocation({
          latitude: result.location.latitude,
          longitude: result.location.longitude
        })

        setClarification(null)

        setStatus(
          `Starting location: ${
            result.location.name ||
            result.location.address
          }`
        )

      } else {

        setClarification({
          ...result,
          context: 'origin'
        })

        setStatus(
          result.candidates?.length
            ? 'Please confirm your starting location.'
            : 'Starting address not found. Try a more specific address.'
        )
      }

    } catch (error) {

      handleError(error)

    } finally {

      setLoading(false)
    }
  }

  async function submitJourney(
    confirmations = confirmedLocations
  ) {

    if (!location) {

      setStatus(
        'Please select your current location or resolve a starting address.'
      )

      return
    }

    setLoading(true)
    setJourney(null)
    setClarification(null)

    setStatus(
      mode === 'ai'
        ? 'AI is planning your journey...'
        : 'Calculating your route...'
    )

    try {

      let result

      if (mode === 'ai') {

        result = await planAIJourney(
          request,
          location,
          confirmations
        )

      } else {

        const stops = waypoints
          .split('\n')
          .map(value => value.trim())
          .filter(Boolean)

        result = await planManualJourney(
          location,
          destination,
          stops,
          confirmations
        )
      }

      if (result.status === 'fallback_required') {

        setMode('manual')
        setConfirmedLocations({})

        setStatus(
          'AI planning is temporarily unavailable. ' +
          'Please enter your destination and stops manually. ' +
          'Your original request has been retained.'
        )

        return
      }

      if (
        result.status === 'clarification_required' ||
        result.status === 'not_found'
      ) {

        setClarification({
          ...result,
          context: 'journey'
        })

        setStatus(
          result.message ||
          'Please clarify your journey request.'
        )

        return
      }

      if (result.status === 'unsupported') {

        setStatus(
          result.message ||
          'This request is not supported.'
        )

        return
      }

      if ([
        'success',
        'constraint_conflict',
        'constraint_warning'
      ].includes(result.status)) {

        setJourney(result)

        setStatus(
          result.evaluation?.message ||
          'Journey calculated successfully.'
        )

      } else {

        setStatus('Unexpected planning response.')
      }

    } catch (error) {

      handleError(error)

    } finally {

      setLoading(false)
    }
  }

  async function confirmCandidate(candidate) {

    if (clarification.context === 'origin') {

      await findStartingLocation(candidate.placeId)
      return
    }

    const key =
      mode === 'ai'
        ? clarification.locationKey
        : String(clarification.locationIndex)

    const updated = {
      ...confirmedLocations,
      [key]: candidate.placeId
    }

    setConfirmedLocations(updated)

    await submitJourney(updated)
  }

  const busy = loading || locating || live.active

  const canPlan =
  sessionReady &&
  location &&
  !busy &&
  (
    mode === 'ai'
      ? request.trim()
      : destination.trim()
  )


    function restoreSavedTrip(trip) {
      const snapshot = trip.journey_snapshot
    
      if (
        !snapshot?.origin ||
        !snapshot?.destination ||
        !snapshot?.route
      ) {
        setStatus(
          'This saved journey does not contain a complete route.'
        )
        return
      }
    
      setJourney({
        ...snapshot,
        status: 'success',
        savedTripId: trip.id
      })
    
      setClarification(null)
      setConfirmedLocations({})
    
      setStatus(
        `Viewing saved journey to ${trip.destination_name}. ` +
        'Route and travel times are historical estimates.'
      )
    }

  return (

    <div className="min-h-screen bg-slate-100 text-slate-900">

      <header className="bg-slate-900 text-white px-6 py-5">

        <div className="flex items-center gap-3">

          <Navigation
            className="text-blue-400"
            size={32}
          />

          <div>

            <h1 className="text-2xl font-bold">
              NavPilot AI
            </h1>

            <p className="text-sm text-slate-400">
              Intelligent journey planning
            </p>

          </div>

        </div>

      </header>

      <main className="grid grid-cols-1 lg:grid-cols-3 gap-5 p-5">

        <section className="bg-white rounded-xl shadow-sm p-6">

          <h2 className="text-xl font-bold mb-2">
            Plan your journey
          </h2>

          <p className="text-sm text-slate-500 mb-5">
            Plan with AI or enter your journey manually.
          </p>

          <div className="grid grid-cols-2 gap-2 mb-6">

            {['ai', 'manual'].map(value => (

              <button
                key={value}
                disabled={busy}
                onClick={() => changeMode(value)}
                className={`rounded-lg p-3 text-sm font-semibold ${
                  mode === value
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >

                {value === 'ai'
                  ? 'AI planning'
                  : 'Manual planning'}

              </button>
            ))}

          </div>

          <label className="block font-semibold mb-2">
            Starting location
          </label>

          <button
            onClick={getLocation}
            disabled={busy}
            className="w-full flex items-center justify-center gap-2 border border-blue-200 bg-blue-50 text-blue-700 rounded-lg p-3 mb-3 disabled:opacity-50"
          >

            <LocateFixed size={18} />

            {locating
              ? 'Finding location...'
              : 'Use my current location'}

          </button>

          <input
            value={startAddress}
            disabled={busy}
            onChange={event => {

              setStartAddress(event.target.value)
              setLocation(null)
              resetPlanning()
            }}
            placeholder="Or enter a starting address"
            className="w-full border border-slate-300 rounded-lg p-3"
          />

          <button
            disabled={busy || !startAddress.trim()}
            onClick={() => findStartingLocation()}
            className="w-full bg-slate-200 rounded-lg p-2 mt-2 mb-3 text-sm font-medium disabled:opacity-50"
          >
            Find starting address
          </button>

          {location && (

            <p className="text-xs text-green-700 mb-5">
              Starting location selected
            </p>
          )}

          {mode === 'ai' ? (

            <>

              <label className="block font-semibold mb-2">
                Describe your trip
              </label>

              <textarea
                value={request}
                disabled={busy}
                onChange={event => {
                  setRequest(event.target.value)
                  resetPlanning()
                }}
                rows={5}
                maxLength={2000}
                placeholder="Take me to Avalon Mall. Stop for gas for five minutes and grab coffee if possible. I must arrive within 30 minutes."
                className="w-full border border-slate-300 rounded-lg p-3 resize-none"
              />

            </>

          ) : (

            <>

              <label className="block font-semibold mb-2">
                Destination
              </label>

              <input
                value={destination}
                disabled={busy}
                maxLength={300}
                onChange={event => {
                  setDestination(event.target.value)
                  resetPlanning()
                }}
                placeholder="Avalon Mall"
                className="w-full border border-slate-300 rounded-lg p-3 mb-4"
              />

              <label className="block font-semibold mb-2">
                Optional waypoints
              </label>

              <textarea
                value={waypoints}
                disabled={busy}
                onChange={event => {
                  setWaypoints(event.target.value)
                  resetPlanning()
                }}
                rows={3}
                placeholder="One address or place per line"
                className="w-full border border-slate-300 rounded-lg p-3"
              />

              {request && (

                <div className="mt-3 text-xs bg-slate-100 rounded-lg p-3">

                  <p className="font-semibold mb-1">
                    Original AI request
                  </p>

                  {request}

                </div>
              )}

            </>
          )}

          <button
            disabled={!canPlan}
            onClick={() => submitJourney()}
            className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white font-semibold rounded-lg p-3 mt-4 hover:bg-blue-700 disabled:opacity-50"
          >

            <Sparkles size={20} />

            {loading
              ? 'Processing...'
              : 'Plan my trip'}

          </button>

          {status && (

            <div
              role="status"
              className="mt-4 p-3 bg-slate-100 rounded-lg text-sm"
            >
              {status}
            </div>
          )}

          {clarification?.candidates?.length > 0 && (

            <div className="mt-4 space-y-2">

              <h3 className="font-semibold">
                Select a location
              </h3>

              {clarification.candidates.map(
                (candidate, index) => (

                  <button
                    key={candidate.placeId ?? index}
                    disabled={busy || !candidate.placeId}
                    onClick={() => confirmCandidate(candidate)}
                    className="w-full text-left border border-slate-200 rounded-lg p-3 hover:bg-blue-50 disabled:opacity-50"
                  >

                    <p className="font-medium text-sm">
                      {candidate.name || candidate.address}
                    </p>

                    <p className="text-xs text-slate-500">
                      {candidate.address}
                    </p>

                  </button>
                )
              )}

            </div>
          )}

          <div className="border-t border-slate-200 mt-6 pt-4 flex items-center gap-2 text-xs text-slate-500">

            <ShieldCheck size={18} />

            Location is used to calculate your journey.
            External mapping services process route requests.

          </div>

        </section>

        <section className="lg:col-span-2 bg-white rounded-xl shadow-sm overflow-hidden">

          <div className="p-5 border-b border-slate-200 flex items-center gap-2">

            <MapPin className="text-blue-600" />

            <h2 className="text-lg font-semibold">
              Journey map
            </h2>

          </div>

          <div className="h-[420px] relative z-0">

          <NavigationMap
            location={location}
            journey={live.active ? live.mapJourney : journey}
            liveLocation={live.position}
          />

          </div>

          {!live.active && (
            <JourneySummary journey={journey} />
          )}

          <LiveNavigation
            live={live}
            journey={journey}
            disabled={loading || locating}
          />

          {journey?.planId && !live.active && (
          <SaveTripButton
            key={journey.planId}
            journey={journey}
            disabled={busy}
            onSaved={() =>
              setHistoryRefreshKey(previous => previous + 1)
            }
          />
        )}

        {sessionReady && (
          <TripHistory
            refreshKey={historyRefreshKey}
            onSelectTrip={restoreSavedTrip}
            disabled={busy}
          />
        )}

        {sessionError && (
          <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {sessionError}
          </p>
        )}

        </section>

      </main>

      <footer className="text-center text-xs text-slate-500 p-4">
        NavPilot AI | Development Prototype
      </footer>

    </div>
  )
}

export default App