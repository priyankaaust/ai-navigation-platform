
import assert from 'node:assert/strict';

import {
    computeRoute
} from '../src/services/routing.service.js';

const origin = {
    name: 'Memorial University',
    latitude: 47.5735,
    longitude: -52.7326
};

const destination = {
    name: 'Avalon Mall',
    latitude: 47.5613565,
    longitude: -52.7539426
};

const waypoint = {
    name: 'The Rooms',
    latitude: 47.5686,
    longitude: -52.7115
};

async function runTests() {

    console.log('\n=== SVC-002: Routing Service Test ===');

    // Test 1: Single-destination routing
    console.log('\nTest 1: Single-destination route');

    const route = await computeRoute([
        origin,
        destination
    ]);

    assert.equal(route.provider, 'openrouteservice');
    assert.equal(route.waypointCount, 2);
    assert.equal(route.segments.length, 1);
    assert.ok(route.distanceMeters > 0);
    assert.ok(route.durationSeconds > 0);
    assert.ok(route.geometry.coordinates.length >= 2);

    console.log({
        provider: route.provider,
        distanceKm: route.distanceKm.toFixed(2),
        durationMinutes: route.durationMinutes.toFixed(2),
        segments: route.segments.length,
        geometryPoints: route.geometry.coordinates.length
    });

    console.log('PASS: Single-destination routing');

    // Test 2: Multi-stop routing
    console.log('\nTest 2: Multi-stop route');

    const multiRoute = await computeRoute([
        origin,
        waypoint,
        destination
    ]);

    assert.equal(multiRoute.waypointCount, 3);
    assert.equal(multiRoute.segments.length, 2);
    assert.ok(multiRoute.distanceMeters > 0);
    assert.ok(multiRoute.durationSeconds > 0);

    console.table(
        multiRoute.segments.map(segment => ({
            segment: segment.segmentNumber,
            from: segment.from.name,
            to: segment.to.name,
            distanceKm: segment.distanceKm.toFixed(2),
            durationMinutes:
                segment.durationMinutes.toFixed(2)
        }))
    );

    console.log({
        totalDistanceKm:
            multiRoute.distanceKm.toFixed(2),
        totalDurationMinutes:
            multiRoute.durationMinutes.toFixed(2),
        geometryPoints:
            multiRoute.geometry.coordinates.length
    });

    console.log('PASS: Multi-stop routing');

    // Test 3: Invalid coordinates
    console.log('\nTest 3: Invalid coordinates');

    await assert.rejects(
        () => computeRoute([
            { latitude: 999, longitude: -52.7 },
            destination
        ]),
        error => error.statusCode === 400
    );

    console.log('PASS: Invalid coordinates rejected');

    // Test 4: Insufficient waypoints
    console.log('\nTest 4: Insufficient waypoints');

    await assert.rejects(
        () => computeRoute([origin]),
        error => error.statusCode === 400
    );

    console.log('PASS: Insufficient waypoints rejected');

    // Test 5: Unsupported routing profile
    console.log('\nTest 5: Unsupported routing profile');

    await assert.rejects(
        () => computeRoute(
            [origin, destination],
            'invalid-profile'
        ),
        error => error.statusCode === 400
    );

    console.log('PASS: Unsupported profile rejected');

    // Test 6: Excessive waypoints
    console.log('\nTest 6: Excessive waypoints');

    await assert.rejects(
        () => computeRoute(Array(11).fill(origin)),
        error => error.statusCode === 400
    );

    console.log('PASS: Excessive waypoints rejected');

    console.log('\n=== SVC-002: ALL 6 TESTS PASSED ===');
}

runTests().catch(error => {
    console.error('\nSVC-002 FAILED:', error.message);
    process.exitCode = 1;
});