
import 'dotenv/config';

import {
    fetchProviderJson,
    ProviderError
} from '../utils/provider-client.js';

import {
    isValidCoordinate
} from '../utils/geo-utils.js';

//const BASE_URL = 'https://api.openrouteservice.org';
const BASE_URL = 'https://api.heigit.org/openrouteservice';

const SUPPORTED_PROFILES = Object.freeze([
    'driving-car',
    'cycling-regular',
    'foot-walking'
]);

const MAX_WAYPOINTS = 10;

// Retrieve the API key securely
function getApiKey() {
    const apiKey = process.env.ORS_API_KEY;

    if (!apiKey) {
        throw new ProviderError(
            'OpenRouteService API key is not configured',
            503
        );
    }

    return apiKey;
}

// Validate routing inputs
function validateRouteInput(points, profile) {

    if (
        !Array.isArray(points) ||
        points.length < 2 ||
        points.length > MAX_WAYPOINTS
    ) {
        throw new ProviderError(
            'A route requires between 2 and 10 locations',
            400
        );
    }

    if (!SUPPORTED_PROFILES.includes(profile)) {
        throw new ProviderError(
            'Unsupported routing profile',
            400
        );
    }

    for (const point of points) {

        if (
            !point ||
            !isValidCoordinate(
                point.latitude,
                point.longitude
            )
        ) {
            throw new ProviderError(
                'Invalid route coordinates',
                400
            );
        }
    }
}

// Normalize the provider response
function normalizeRoute(data, points, profile) {

    const feature = data?.features?.[0];

    const summary = feature?.properties?.summary;
    const segments = feature?.properties?.segments;
    const geometry = feature?.geometry;

    //console.log('DEBUG ROUTE RESPONSE:', {
    //    summary,
    //    segments,
    //    geometryType: geometry?.type,
    //    geometryPoints: geometry?.coordinates?.length,
    //    expectedSegments: points.length - 1
    //});

    const validMetric = value =>
        Number.isFinite(value) && value >= 0;

    if (
        !summary ||
        !validMetric(summary.distance) ||
        !validMetric(summary.duration) ||
        !Array.isArray(segments) ||
        segments.length !== points.length - 1 ||
        geometry?.type !== 'LineString' ||
        !Array.isArray(geometry.coordinates) ||
        geometry.coordinates.length < 2
    ) {
        throw new ProviderError(
            'Invalid routing provider response'
        );
    }

    const validGeometry = geometry.coordinates.every(
        coordinate =>
            Array.isArray(coordinate) &&
            isValidCoordinate(
                coordinate[1],
                coordinate[0]
            )
    );

    if (!validGeometry) {
        throw new ProviderError(
            'Invalid route geometry'
        );
    }

    const normalizedSegments = segments.map(
        (segment, index) => {

            if (
                !validMetric(segment.distance) ||
                !validMetric(segment.duration)
            ) {
                throw new ProviderError(
                    'Invalid route segment'
                );
            }

            return {
                segmentNumber: index + 1,

                from: points[index],

                to: points[index + 1],

                distanceMeters: segment.distance,

                distanceKm:
                    segment.distance / 1000,

                durationSeconds: segment.duration,

                durationMinutes:
                    segment.duration / 60
            };
        }
    );

    return {
        provider: 'openrouteservice',

        profile,

        waypointCount: points.length,

        distanceMeters: summary.distance,

        distanceKm: summary.distance / 1000,

        durationSeconds: summary.duration,

        durationMinutes: summary.duration / 60,

        segments: normalizedSegments,

        geometry: {
            type: 'LineString',
            coordinates: geometry.coordinates
        }
    };
}

// Public routing service
export async function computeRoute(
    points,
    profile = 'driving-car'
) {

    validateRouteInput(points, profile);

    const apiKey = getApiKey();

    const coordinates = points.map(point => [
        point.longitude,
        point.latitude
    ]);

    const url =
        `${BASE_URL}/v2/directions/${profile}/geojson`;

    const data = await fetchProviderJson(url, {
        method: 'POST',

        headers: {
            Authorization: apiKey,
            'Content-Type': 'application/json',
            Accept: 'application/geo+json'
        },

        body: JSON.stringify({
            coordinates,
            instructions: true
        })
    });

    //console.log(data);

    return normalizeRoute(data, points, profile);
}