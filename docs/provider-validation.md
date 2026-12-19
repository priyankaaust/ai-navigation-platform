# Mapping Provider Validation

## 1. Purpose

External mapping providers are tested independently before integration into the backend and AI orchestration layer. This approach isolates authentication, connectivity, data quality and provider-specific issues.

## 2. Geoapify Geocoding API

**Test ID:** GEO-001  
**Test date:** December 18, 2026  
**Test type:** Manual API smoke test  
**Execution environment:** Ubuntu WSL, Node.js  
**Integration stage:** Before backend service implementation

### Test Input

Avalon Mall, St. John's, Newfoundland, Canada

### Expected Result

- HTTP status 200.
- At least one relevant geographic candidate.
- Valid latitude and longitude values.
- No API credential exposure in terminal output.

### Actual Result

- HTTP status: 200.
- Number of candidates: 3.
- First candidate: Avalon Mall, MacPherson Avenue, St. John's, NL A1B 2B8, Canada.
- Latitude: 47.5613565.
- Longitude: -52.7539426.

### Test Status

PASS — API connectivity, authentication and basic geocoding.

### Observations

The provider returned multiple geographic candidates. This demonstrates the importance of candidate validation and ambiguity resolution rather than automatically accepting every search result.

### Evidence

See `evidence/GEO-001-geocoding-success.png`.

### Limitations

This test verifies basic connectivity and geocoding for one destination. It does not establish comprehensive geographic coverage, coordinate accuracy or production reliability.