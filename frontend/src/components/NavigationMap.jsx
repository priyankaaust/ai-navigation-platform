
/**
 * @file NavigationMap.jsx
 * @description Displays current location, verified
 * journey stops and provider-generated route geometry.
 */

import { useEffect, useMemo } from 'react'
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  useMap
} from 'react-leaflet'

import L from 'leaflet'

import 'leaflet/dist/leaflet.css'

const DEFAULT_CENTER = [47.5615, -52.7126]

function createMarker(color, label) {

  return L.divIcon({

    className: '',

    html: `
      <div style="
        background:${color};
        color:white;
        width:30px;
        height:30px;
        border:3px solid white;
        border-radius:50%;
        display:flex;
        align-items:center;
        justify-content:center;
        font-weight:bold;
        box-shadow:0 2px 6px #0005;
      ">${label}</div>
    `,

    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -15]
  })
}

const originIcon = createMarker('#2563eb', 'S')
const destinationIcon = createMarker('#dc2626', 'D')
const liveIcon = createMarker('#16a34a', 'L')

function MapViewport({ location, routePositions }) {

  const map = useMap()

  useEffect(() => {

    if (routePositions.length > 1) {

      map.fitBounds(routePositions, {
        padding: [40, 40],
        maxZoom: 16
      })

    } else if (location) {

      map.setView([
        location.latitude,
        location.longitude
      ], 14)
    }

  }, [map, location, routePositions])

  return null
}

export default function NavigationMap({
  location,
  journey,
  liveLocation = null
}) {

  // GeoJSON uses longitude, latitude.
  // Leaflet uses latitude, longitude.

  const coordinates = journey?.route?.geometry?.coordinates

const routePositions = useMemo(
  () => coordinates?.map(
    ([longitude, latitude]) => [
      latitude,
      longitude
    ]
  ) ?? [],
  [coordinates]
)

  const origin = journey?.origin ?? location

  const stops = journey?.stops?.length
  ? journey.stops.map(stop => stop.location)
  : journey?.waypoints ?? []

  const destination = journey?.destination

  return (

    <MapContainer
      center={DEFAULT_CENTER}
      zoom={13}
      style={{ height: '100%', width: '100%' }}
    >

      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      <MapViewport
        location={location}
        routePositions={routePositions}
      />

      {origin && (

        <Marker
          position={[
            origin.latitude,
            origin.longitude
          ]}
          icon={originIcon}
        >
          <Popup>Starting location</Popup>
        </Marker>
      )}

      {liveLocation && (

      <Marker
        position={[
          liveLocation.latitude,
          liveLocation.longitude
        ]}
        icon={liveIcon}
      >

        <Popup>
          Live GPS position
          {' — '}
          Accuracy: {Math.round(liveLocation.accuracy)} m
        </Popup>

      </Marker>
      )}

      {stops.map((stop, index) => (

        <Marker
          key={`${index}-${stop.placeId ?? stop.name}`}
          position={[
            stop.latitude,
            stop.longitude
          ]}
          icon={createMarker('#d97706', index + 1)}
        >
          <Popup>
            Stop {index + 1}: {stop.name || stop.address}
          </Popup>
        </Marker>
      ))}

      {destination && (

        <Marker
          position={[
            destination.latitude,
            destination.longitude
          ]}
          icon={destinationIcon}
        >
          <Popup>
            {destination.name || destination.address}
          </Popup>
        </Marker>
      )}

      {routePositions.length > 1 && (

        <Polyline
          positions={routePositions}
          pathOptions={{
            color: '#2563eb',
            weight: 6,
            opacity: 0.85
          }}
        />
      )}

    </MapContainer>
  )
}