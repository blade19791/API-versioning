# API Versioning

A small Express 5 / Node.js (ES modules) project used to practise and demonstrate
API versioning strategies. It exposes the same `user` resource in two shapes and
shows how to support old clients, signal deprecation, and retire an old URL
without leaving callers guessing what happened.

## What is implemented

| Concern | How it is done |
| --- | --- |
| URL versioning | Version segment in the path: `/api/v1/...`, `/api/v2/...` |
| Header versioning | Vendor media types in the `Accept` header on one stable URL: `/api/user` |
| Backward compatibility | The v1 response shape is kept in code and is still served via the header-versioned endpoint, so clients can migrate gradually |
| Deprecation | The v1 URL sends `Deprecation` and `Sunset` headers plus a `410 Gone` JSON body with a replacement path |

## Getting started

Requirements: Node.js with ES module support, npm.

```bash
npm install
```

Create a `.env` file with a port (it is gitignored on purpose):

```env
PORT=3000
```

Then start the server:

```bash
node src/server.js
# or, if nodemon is installed:
npm run dev
```

> Note: `npm run dev` uses `nodemon`, which is not declared in `package.json`.
> Use `node src/server.js` unless you install nodemon separately.

## Project structure

```
src/
├── server.js                              # App entry point: mounts routes, deprecation middleware
├── routes/
│   ├── v1/user.route.js                   # Legacy /user route (kept for the v1 shape)
│   ├── v2/user.route.js                   # Current /user route
│   └── header-versioning/user.route.js    # /api/user route, dispatches on Accept
└── controllers/
    ├── v1/user.controller.js              # Flat legacy payload: { id, name }
    ├── v2/user.controller.js              # Version 2 payload: { user: { id, name, email } }
    └── header-versioning/user.controller.js  # Returns either shape based on Accept
```

## 1. URL versioning

The version is part of the URL, so each version has its own router and controller.

**Current version — `GET /api/v2/user`**

```json
{
  "user": {
    "id": 1,
    "name": "John Doe",
    "email": "John@gmail.com"
  }
}
```

Status: `200 OK`.

**Legacy version — v1**

The v1 implementation (`src/routes/v1/user.route.js` and
`src/controllers/v1/user.controller.js`) returns the older flat shape:

```json
{ "id": 1, "name": "John Doe" }
```

The v2 envelope and the new `email` field are breaking changes, which is why they
live under a new version rather than being added to v1.

In `src/server.js` the v1 URL is **retired**: the v1 router is not mounted. Every
request under `/api/v1` is intercepted by middleware and receives:

- `Deprecation: true`
- `Sunset: Sat 30 Dec 2023 00:00:00 GMT`
- `410 Gone` with a JSON body:

```json
{
  "message": "This API version is no longer supported. Please upgrade to the latest version.",
  "replacement": "/api/v2/user"
}
```

Returning `410 Gone` (instead of a bare `404`) tells clients the resource used to
exist and gives them the replacement path. To re-enable the legacy URL during a
migration, mount `src/routes/v1/user.route.js` at `/api/v1` **before** the
deprecation middleware in `src/server.js`.

## 2. Header (media type) versioning

The URL stays stable — `GET /api/user` — and the client selects a representation
with an `Accept` vendor media type. This is handled by
`src/controllers/header-versioning/user.controller.js`.

| `Accept` header | Response | Status |
| --- | --- | --- |
| `application/vnd.api.v1+json` | `{ "id": 1, "name": "John Doe" }` | `200 OK` |
| `application/vnd.api.v2+json` | `{ "user": { "id": 1, "name": "John Doe", "email": "John@gmail.com" } }` | `200 OK` |
| Missing or any other value | `{ "message": "Not Acceptable. Please specify a valid version in the Accept header." }` | `406 Not Acceptable` |

Unlike URL versioning, header versioning lets both representations coexist on a
single endpoint — useful when a client needs the old shape for some calls and the
new shape for others, without changing URLs.

## 3. Backward compatibility

- The v1 payload shape is preserved in `src/controllers/v1/user.controller.js` and
  is still available through `Accept: application/vnd.api.v1+json` on `/api/user`.
- Existing v1 clients get an explicit, machine-readable migration signal on the
  old URL (`410` + `replacement`) rather than a confusing `404`.
- v2 is additive in data (`email`) and structural (the `user` envelope), so
  consumers must opt in by using the v2 URL or v2 media type.

## 4. Deprecation

Deprecation is expressed with standard HTTP headers rather than only a message:

- `Deprecation: true` marks the version as deprecated.
- `Sunset` tells clients when the version goes away.
- `410 Gone` confirms the v1 URL has already been retired and names the successor.

The `Sunset` value in `src/server.js` is a hardcoded example date and is already
in the past. Set a real, future date (and keep it in sync with your migration
window) before using this pattern in production.

## Example requests

```bash
# Current URL version
curl -i http://localhost:3000/api/v2/user

# Retired URL version (410 + Deprecation/Sunset headers)
curl -i http://localhost:3000/api/v1/user

# Header versioning — legacy representation
curl -i -H 'Accept: application/vnd.api.v1+json' http://localhost:3000/api/user

# Header versioning — current representation
curl -i -H 'Accept: application/vnd.api.v2+json' http://localhost:3000/api/user

# No Accept version → 406
curl -i http://localhost:3000/api/user
```

## Current limitations

- User data is hardcoded in the controllers; there is no database or persistence.
- `Accept` matching is an exact string comparison — parameters and quality values
  (`q=`) are not parsed.
- The `Sunset` date is static and stale.
- `npm test` is a placeholder; there are no automated tests yet.
- `node_modules/`, `.env`, logs, and build output are excluded via `.gitignore`.
