import { useState } from 'react'
import {
  Navigation,
  MapPin,
  Sparkles,
  History,
  Route,
  LocateFixed,
  Clock,
  ShieldCheck
} from 'lucide-react'

function App() {
  const [request, setRequest] = useState('')
  const [location, setLocation] = useState(null)
  const [status, setStatus] = useState('')
  const [locating, setLocating] = useState(false)

  function getLocation() {
    if (!navigator.geolocation) {
      setStatus('Geolocation is not supported by your browser.')
      return
    }

    setLocating(true)
    setStatus('Requesting location permission...')

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude
        })
        setStatus('Location acquired successfully.')
        setLocating(false)
      },
      (error) => {
        setLocation(null)
        setStatus(
          error.code === 1
            ? 'Location permission denied. Manual address entry is available.'
            : 'Unable to acquire location. Please enter an address manually.'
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

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">

      <header className="bg-slate-900 text-white px-6 py-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Navigation className="text-blue-400" size={32} />
            <div>
              <h1 className="text-2xl font-bold">NavPilot AI</h1>
              <p className="text-sm text-slate-400">
                Intelligent journey planning
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-slate-300">
            <History size={20} />
            <span>Trip history</span>
          </div>
        </div>
      </header>

      <main className="grid grid-cols-1 lg:grid-cols-3 gap-5 p-5">

        <section className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-xl font-bold mb-2">
            Plan your journey
          </h2>

          <p className="text-sm text-slate-500 mb-6">
            Tell us where you want to go and what you need along the way.
          </p>

          <label className="block font-semibold mb-2">
            Starting location
          </label>

          <button
            onClick={getLocation}
            disabled={locating}
            className="w-full flex items-center justify-center gap-2 border border-blue-200 bg-blue-50 text-blue-700 rounded-lg p-3 mb-3 hover:bg-blue-100 disabled:opacity-50"
          >
            <LocateFixed size={18} />
            {locating ? 'Finding location...' : 'Use my current location'}
          </button>

          {location && (
            <div className="text-xs text-green-700 mb-3">
              GPS location acquired
            </div>
          )}

          <input
            type="text"
            placeholder="Or enter a starting address"
            className="w-full border border-slate-300 rounded-lg p-3 mb-5"
          />

          <label className="block font-semibold mb-2">
            Describe your trip
          </label>

          <textarea
            value={request}
            onChange={(e) => setRequest(e.target.value)}
            rows={5}
            placeholder="Take me to Avalon Mall, stop for gas and coffee, and arrive before 4:30 PM."
            className="w-full border border-slate-300 rounded-lg p-3 resize-none"
          />

          <button
            disabled={!request.trim()}
            onClick={() => setStatus('AI trip planning will be connected in the next development stage.')}
            className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white font-semibold rounded-lg p-3 mt-4 hover:bg-blue-700 disabled:opacity-50"
          >
            <Sparkles size={20} />
            Plan my trip
          </button>

          {status && (
            <div role="status" className="mt-4 p-3 bg-slate-100 rounded-lg text-sm">
              {status}
            </div>
          )}

          <div className="border-t border-slate-200 mt-6 pt-4 flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck size={18} />
            Location is not stored by this prototype.
          </div>
        </section>

        <section className="lg:col-span-2 bg-white rounded-xl shadow-sm overflow-hidden">

          <div className="p-5 border-b border-slate-200 flex items-center gap-2">
            <MapPin className="text-blue-600" />
            <h2 className="text-lg font-semibold">Journey map</h2>
          </div>

          <div className="min-h-[420px] bg-slate-200 flex flex-col items-center justify-center text-slate-500">
            <MapPin size={48} className="mb-4 text-slate-400" />
            <p className="font-semibold">Interactive map</p>
            <p className="text-sm mt-2">Map provider integration pending</p>
          </div>

          <div className="grid grid-cols-3 divide-x divide-slate-200 p-5">
            <div className="text-center">
              <Route className="mx-auto mb-2 text-blue-600" />
              <p className="text-sm text-slate-500">Distance</p>
              <p className="font-bold">-- km</p>
            </div>

            <div className="text-center">
              <Clock className="mx-auto mb-2 text-blue-600" />
              <p className="text-sm text-slate-500">Travel time</p>
              <p className="font-bold">-- min</p>
            </div>

            <div className="text-center">
              <MapPin className="mx-auto mb-2 text-blue-600" />
              <p className="text-sm text-slate-500">Stops</p>
              <p className="font-bold">--</p>
            </div>
          </div>

        </section>
      </main>

      <footer className="text-center text-xs text-slate-500 p-4">
        NavPilot AI | Development Prototype
      </footer>

    </div>
  )
}

export default App
