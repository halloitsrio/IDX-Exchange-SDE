# IDX Exchange: Property Search

A Zillow/Redfin-style property search app backed by real MLS data (about 24,000 listings). Users can search and filter listings, page through results, view a property detail page with photos, map, and open house schedule, and save favorites.

![Listings page](docs/screenshot.png)

## Features

- Searchable, filterable listings grid (city, ZIP, min/max price, beds, baths) with pagination
- Property detail page with photo gallery and lightbox, Google Maps embed, and open house schedule
- Photo carousel on every listing card
- Favorites saved in the browser (`localStorage`) with a dedicated Favorites page
- REST API with input validation, parameterized SQL, and request logging
- Database indexes tuned with `EXPLAIN`
- Unit and route tests for both the backend and the frontend

## Tech stack

| Layer | Technology | Version |
|---|---|---|
| Frontend | React (Create React App) | React ^19.3.1, react-scripts 5.0.1 |
| Routing | React Router | ^6 |
| Backend | Node.js + Express | Express ^5.2.1, Node.js LTS (run `node -v` and record it here) |
| DB driver | mysql2 | ^3.24.5 |
| Config / CORS | dotenv, cors | ^18.0.5, ^2.8.6 |
| Dev server | nodemon | ^3.1.14 |
| Database | MySQL in Docker | MySQL 8 (`mysql:8` image) |
| Frontend tests | Jest, React Testing Library | @testing-library/react ^16.3.3, jest-dom ^6.9.1, user-event ^13.5.0 |
| Backend tests | Jest, Supertest | see `backend/package.json` |

## Architecture

```
React (port 3000)  --/api/* dev proxy-->  Express API (port 5000)  --mysql2 pool-->  MySQL 8 in Docker (port 3306)
```

React never connects to MySQL directly. All data goes through the Express API. In development, the `"proxy"` setting in `frontend/package.json` forwards any `/api/*` request from port 3000 to port 5000, so the browser sees a single origin and no CORS setup is needed in the frontend code.

### Project structure

```
backend/
  server.js            Express app: middleware, health check, route mounting
  db.js                MySQL connection pool (credentials come from .env)
  routes/properties.js List, detail, and open house endpoints
  tests/               Jest + Supertest route tests (database pool is mocked)
frontend/src/
  api/                 client.js: the only place that calls the backend
  components/          Reusable UI: PropertyCard, PropertyFilters, Pagination,
                       image carousel and gallery, map, open houses, nav, error boundary
  pages/               One component per route: Listings, PropertyDetail, Favorites
  hooks/               useFavorites: localStorage-backed shared favorites state
  utils/               photos.js: safe parsing of the L_Photos JSON string
```

### Key design decisions

- **Parameterized queries only.** Filter values are never concatenated into SQL. The route builds a `conditions` array and a parallel `values` array, so each `?` lines up with one value, and this blocks SQL injection.
- **Connection pool.** Connections are opened once and reused instead of one per request, which avoids repeated handshakes and MySQL's connection limit.
- **Functional index for city.** The data has inconsistent casing and spacing, so city matching uses `LOWER(TRIM(L_City))`. A normal index can't be used through those functions, so the city indexes are built on the same expression.
- **Defensive photo parsing.** `L_Photos` is a JSON string that is sometimes empty or malformed. `parsePhotos` never throws and returns an empty array on any problem.
- **Stale-response guard.** `ListingsPage` ignores responses from requests that were superseded by a newer search, so old results can't flash back in.

## Local setup (from a fresh machine)

### 1. Install prerequisites

- [Node.js](https://nodejs.org) (LTS) and npm
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (start it and wait until it says it is running)
- [Git](https://git-scm.com)

Check them: `node -v`, `npm -v`, `docker --version`, `git --version`.

### 2. Clone the repository

```bash
git clone https://github.com/halloitsrio/IDX-Exchange-SDE.git
cd IDX-Exchange-SDE
```

### 3. Start MySQL in Docker

Pick a root password and use it everywhere below in place of `YOUR_PASSWORD`.

```bash
docker run --name idx-mysql-local -e MYSQL_ROOT_PASSWORD=YOUR_PASSWORD -e MYSQL_DATABASE=rets -p 3306:3306 -d mysql:8
docker ps
```

`docker ps` should list `idx-mysql-local`. Wait about 30 seconds on first start while MySQL initializes. After a reboot, restart it with `docker start idx-mysql-local`.

### 4. Import the data

You need the two SQL files provided with the project, `rets_property.sql` and `rets_openhouse.sql`. From the folder that contains them:

```bash
docker exec -i -e MYSQL_PWD=YOUR_PASSWORD idx-mysql-local mysql -u root rets < rets_property.sql
docker exec -i -e MYSQL_PWD=YOUR_PASSWORD idx-mysql-local mysql -u root rets < rets_openhouse.sql
```

Verify:

```bash
docker exec -it idx-mysql-local mysql -u root -p rets
```

```sql
SHOW TABLES;                          -- rets_property, rets_openhouse
SELECT COUNT(*) FROM rets_property;   -- non-zero
SELECT COUNT(*) FROM rets_openhouse;  -- non-zero
```

### 5. Add the database indexes

In the same MySQL shell. The first line is needed because the `active_check` column has a zero-date default that MySQL 8's strict mode rejects when rebuilding the table.

```sql
SET SESSION sql_mode = '';
CREATE INDEX idx_city_price ON rets_property ((LOWER(TRIM(L_City))), L_SystemPrice);
CREATE INDEX idx_zip ON rets_property (L_Zip);
CREATE INDEX idx_beds_baths ON rets_property (L_Keyword2, LM_Dec_3);
CREATE INDEX idx_zip_price ON rets_property (L_Zip, L_SystemPrice);
CREATE INDEX idx_city_beds_price ON rets_property ((LOWER(TRIM(L_City))), L_Keyword2, L_SystemPrice);
SHOW INDEXES FROM rets_property;
```

Type `exit` to leave the shell.

### 6. Configure and start the backend

Create `backend/.env` (this file is git-ignored and must never be committed):

```
PORT=5000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=YOUR_PASSWORD
DB_NAME=rets
```

```bash
cd backend
npm install
npm run dev
```

You should see `Server running on port 5000`. Check `http://localhost:5000/api/health`, which should return `{"status":"ok","database":"connected"}`.

### 7. Configure and start the frontend

In a second terminal, create `frontend/.env`:

```
DANGEROUSLY_DISABLE_HOST_CHECK=true
REACT_APP_GOOGLE_MAPS_API_KEY=your_key_here
```

The first line works around a Create React App dev-server check that otherwise rejects the proxy setting. It only affects the local dev server. The Google Maps key is optional: without it, the detail page shows "Map unavailable" and everything else still works. To get a key, enable the **Maps Embed API** in Google Cloud Console and restrict the key to `http://localhost:3000/*` and the Maps Embed API only. Restart the dev server after editing `.env`.

```bash
cd frontend
npm install
npm start
```

Open `http://localhost:3000`. You should see the filter form and a grid of property cards.

### Troubleshooting

| Symptom | Likely cause |
|---|---|
| Page shows "Cannot reach the server" | Backend isn't running, or MySQL container is stopped (`docker ps`) |
| `ECONNREFUSED` in the frontend terminal | Same: nothing is listening on port 5000 |
| `Access denied` from the backend | `DB_PASSWORD` in `backend/.env` doesn't match the Docker root password |
| `ERROR 1067 ... 'active_check'` on `CREATE INDEX` | Run `SET SESSION sql_mode = '';` first |
| `npm run dev` says "Missing script" | You're in the wrong folder (`dev` exists only in `backend/`; the frontend uses `npm start`) |

## Running the tests

```bash
cd backend && npm test            # route tests (database pool is mocked, no MySQL needed)
cd backend && npm run test:coverage

cd frontend && npm test -- --watchAll=false
cd frontend && npm run test:coverage
```

## API reference

Base URL in development: `http://localhost:5000`. All responses are JSON. Example values are illustrative.

### `GET /api/health`

Checks that the server can reach the database.

```bash
curl http://localhost:5000/api/health
```

```json
{ "status": "ok", "database": "connected" }
```

If MySQL is unreachable, the server returns HTTP 500 with `{ "status": "error", "database": "disconnected" }` and stays running.

### `GET /api/properties`

Paginated, filterable list of properties.

| Parameter | Type | Rules | Default |
|---|---|---|---|
| `city` | string | Non-empty. Case and surrounding spaces are ignored | none |
| `zipcode` | string | Exactly 5 digits | none |
| `minPrice` | integer | 0 or greater, and not above `maxPrice` | none |
| `maxPrice` | integer | 0 or greater | none |
| `beds` | integer | 0 or greater. Matches that many **or more** | none |
| `baths` | integer | 0 or greater. Matches that many **or more** | none |
| `limit` | integer | 1 to 100 | 20 |
| `offset` | integer | 0 or greater | 0 |

```bash
curl "http://localhost:5000/api/properties?city=Irvine&minPrice=300000&beds=3&limit=20&offset=0"
```

```json
{
  "total": 216,
  "limit": 20,
  "offset": 0,
  "results": [
    {
      "id": 1,
      "L_ListingID": "123456789",
      "L_Address": "123 Example St",
      "L_City": "Irvine",
      "L_State": "CA",
      "L_Zip": "92602",
      "L_SystemPrice": 850000,
      "beds": 3,
      "baths": "2.5",
      "sqft": 1850,
      "L_Photos": "[\"https://example.com/photo1.jpg\",\"https://example.com/photo2.jpg\"]"
    }
  ]
}
```

`total` is the number of rows matching the filters, ignoring `limit` and `offset`. `baths` can arrive as a string because MySQL returns DECIMAL values that way. `L_Photos` is a JSON string, not an array.

**Errors**

`400` for invalid input, with a message per problem:

```json
{
  "error": "Invalid query parameters",
  "details": ["limit must be an integer between 1 and 100"]
}
```

`500` for unexpected failures: `{ "error": "Internal server error" }`.

### `GET /api/properties/:id`

Returns one property, with every column, looked up by `L_ListingID`.

`:id` must be 1 to 50 characters from `A-Z a-z 0-9 _ -`.

```bash
curl http://localhost:5000/api/properties/123456789
```

```json
{
  "id": 1,
  "L_ListingID": "123456789",
  "L_Address": "123 Example St",
  "L_City": "Irvine",
  "L_State": "CA",
  "L_Zip": "92602",
  "L_SystemPrice": 850000,
  "L_Keyword2": 3,
  "LM_Dec_3": "2.5",
  "LM_Int2_3": 1850,
  "YearBuilt": 1998,
  "L_Remarks": "Bright corner home...",
  "LMD_MP_Latitude": "33.7175000000",
  "LMD_MP_Longitude": "-117.8311000000"
}
```

(Trimmed here; the real response contains all columns of `rets_property`.)

| Status | Meaning | Body |
|---|---|---|
| 400 | Malformed or oversized ID | `{ "error": "Invalid listing ID. Use 1-50 letters, numbers, dashes, or underscores." }` |
| 404 | No property with that ID | `{ "error": "Property 123456789 not found" }` |
| 500 | Unexpected failure | `{ "error": "Internal server error" }` |

### `GET /api/properties/:id/openhouses`

Returns the open house events for a property, ordered by date and then start time. The property must exist. A property with no events returns `[]` with status 200.

```bash
curl http://localhost:5000/api/properties/123456789/openhouses
```

```json
[
  {
    "id": 10,
    "L_ListingID": "123456789",
    "OpenHouseDate": "2026-12-06T00:00:00.000Z",
    "OH_StartTime": "13:00:00",
    "OH_EndTime": "16:00:00",
    "all_data": "{\"OpenHouseRemarks\":\"Light refreshments served.\"}"
  }
]
```

`all_data` is a JSON string. The remarks live inside it as `OpenHouseRemarks` and are extracted in the frontend component. The response also includes the remaining `rets_openhouse` columns.

| Status | Meaning |
|---|---|
| 400 | Malformed or oversized ID |
| 404 | The property doesn't exist in `rets_property` |
| 500 | Unexpected failure |

## Database schema summary

The column names use an older RETS naming convention and do not match standard MLS field names.

### `rets_property` (about 24,000 rows, 126 columns)

| Column | Meaning |
|---|---|
| `id` | Row number |
| `L_ListingID` | Listing ID (used in URLs and as the link to open houses) |
| `L_Address`, `L_City`, `L_State`, `L_Zip` | Address fields |
| `L_SystemPrice` | Price |
| `L_Keyword2` | Bedrooms |
| `LM_Dec_3` | Bathrooms (decimal, e.g. 2.5) |
| `LM_Int2_3` | Square footage |
| `L_Photos` | JSON array of photo URLs, stored as text |
| `LMD_MP_Latitude`, `LMD_MP_Longitude` | Map coordinates |
| `L_Remarks`, `YearBuilt`, `LotSizeAcres` | Description and details |

### `rets_openhouse`

| Column | Meaning |
|---|---|
| `id` | Primary key |
| `L_ListingID` | Links to `rets_property.L_ListingID` |
| `OpenHouseDate`, `OH_StartTime`, `OH_EndTime` | When the event happens |
| `all_data` | JSON blob; contains `OpenHouseRemarks` and other fields |

### Relationship

`rets_openhouse.L_ListingID` refers to `rets_property.L_ListingID` (one property, many open houses). It is a logical link only: there is no enforced foreign key, so some open house rows reference listings that are not in `rets_property`.

### Indexes on `rets_property`

| Index | Columns | Serves |
|---|---|---|
| `idx_city_price` | `LOWER(TRIM(L_City))`, `L_SystemPrice` | City, or city and price |
| `idx_zip` | `L_Zip` | ZIP |
| `idx_beds_baths` | `L_Keyword2`, `LM_Dec_3` | Beds and baths |
| `idx_zip_price` | `L_Zip`, `L_SystemPrice` | ZIP and price range |
| `idx_city_beds_price` | `LOWER(TRIM(L_City))`, `L_Keyword2`, `L_SystemPrice` | City, beds, and price |

Equality columns come first and range columns last, because an index stops narrowing after its first range column. Tuning notes and `EXPLAIN` output are in `backend/docs/performance.md`.

## Known issues and future improvements

**Known issues**

- Filters and the current page are kept in component state, so going back from a detail page resets them. A fix is to store them in the URL query string.
- The Google Maps embed needs an API key, which is not set up yet. Without it, the map area shows a "Map unavailable" message.
- Favorites are stored as a snapshot in the browser, so a saved price can go stale, and favorites don't sync across browsers or devices.
- The list endpoint returns the full `L_Photos` text for each of the 20 listings, which makes responses heavier than necessary.
- Open house dates are serialized as timestamps and can display one day off, depending on the viewer's time zone.
- `beds` and `baths` are minimums (`>=`), not exact matches.
- Some open house rows reference listings missing from `rets_property`, so their endpoint returns 404.
- `rets_property.id` is not declared as a primary key in the provided schema, so `ORDER BY id` sorts rows instead of reading an index.
- Create React App is no longer actively maintained, and `npm start` prints deprecation warnings that come from its build tooling.
- The `proxy` setting only works in development. A production deployment needs a real reverse proxy or a configured API base URL.

**Future improvements**

- A "Go to page" box in the pagination component for large result sets
- Floating-label inputs for the filter form (Material UI)
- A "get many by ID" endpoint so favorites can show fresh data
- Move from Create React App to Vite
- Add a primary key on `rets_property.id`, and a `limit` on payload size by excluding `L_Photos` from the list query in favor of a thumbnail URL