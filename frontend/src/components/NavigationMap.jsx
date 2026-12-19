import { useEffect } from 'react'
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup,
  useMap
} from 'react-leaflet'

import 'leaflet/dist/leaflet.css'

const DEFAULT_CENTER = [47.5615, -52.7126]

function MapUpdater({ location }) {
  const map = useMap()

  useEffect(() => {
    if (location) {
      map.flyTo(
        [location.latitude, location.longitude],
        15,
        { duration: 1.5 }
      )
    }
  }, [location, map])

  return null
}

export default function NavigationMap({ location }) {
  const center = location
    ? [location.latitude, location.longitude]
    : DEFAULT_CENTER

  return (
    <MapContainer
      center={center}
      zoom={13}
      scrollWheelZoom={true}
      style={{
        height: '100%',
        width: '100%',
        minHeight: '420px',
        borderRadius: '12px'
      }}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      <MapUpdater location={location} />

      {location && (
        <CircleMarker
          center={[
            location.latitude,
            location.longitude
          ]}
          radius={9}
          pathOptions={{
            color: '#ffffff',
            fillColor: '#2563eb',
            fillOpacity: 1,
            weight: 3
          }}
        >
          <Popup>Your current location</Popup>
        </CircleMarker>
      )}
    </MapContainer>
  )
}
