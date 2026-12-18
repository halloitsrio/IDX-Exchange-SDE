const express = require("express");
const request = require("supertest");

// Replace the real MySQL pool with a fake whose query() we control,
// so these tests need no database and run in milliseconds.
jest.mock("../db", () => ({ query: jest.fn() }));

const pool = require("../db");
const propertiesRouter = require("../routes/properties");

// A tiny app that mounts only the router under test, the same way server.js does.
const app = express();
app.use(express.json());
app.use("/api/properties", propertiesRouter);

const sampleRow = { id: 1, L_ListingID: "123", L_City: "Irvine", L_SystemPrice: 500000 };

// The list route runs two queries in order: a COUNT, then the page of rows.
function mockListResults(total, rows) {
  pool.query
    .mockResolvedValueOnce([[{ total }]])
    .mockResolvedValueOnce([rows]);
}

beforeEach(() => {
  pool.query.mockReset();
});

describe("GET /api/properties", () => {
  test("returns the first 20 properties with a total by default", async () => {
    mockListResults(87, [sampleRow]);

    const res = await request(app).get("/api/properties");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ total: 87, limit: 20, offset: 0, results: [sampleRow] });

    // No filters: the count query has no WHERE clause and no values
    const [countSql, countValues] = pool.query.mock.calls[0];
    expect(countSql).not.toMatch(/WHERE/);
    expect(countValues).toEqual([]);
    // The page query gets LIMIT 20 OFFSET 0
    expect(pool.query.mock.calls[1][1]).toEqual([20, 0]);
  });

  test("pagination: limit and offset are passed to the query", async () => {
    mockListResults(87, []);

    const res = await request(app).get("/api/properties?limit=10&offset=20");

    expect(res.body).toMatchObject({ limit: 10, offset: 20 });
    expect(pool.query.mock.calls[1][1]).toEqual([10, 20]);
  });

  test.each([
    ["city", "city=Irvine", ["irvine"], /LOWER\(TRIM\(L_City\)\) = \?/],
    ["city ignores casing and spaces", "city=%20IRVINE%20", ["irvine"], /LOWER\(TRIM\(L_City\)\) = \?/],
    ["zipcode", "zipcode=92602", ["92602"], /L_Zip = \?/],
    ["minPrice", "minPrice=300000", [300000], /L_SystemPrice >= \?/],
    ["maxPrice", "maxPrice=900000", [900000], /L_SystemPrice <= \?/],
    ["beds", "beds=3", [3], /L_Keyword2 >= \?/],
    ["baths", "baths=2", [2], /LM_Dec_3 >= \?/],
  ])("filter: %s", async (_name, queryString, expectedValues, sqlPattern) => {
    mockListResults(5, [sampleRow]);

    const res = await request(app).get(`/api/properties?${queryString}`);

    expect(res.status).toBe(200);
    const [sql, values] = pool.query.mock.calls[0];
    expect(sql).toMatch(sqlPattern); // the right column is filtered...
    expect(values).toEqual(expectedValues); // ...with the right (parameterized) value
  });

  // This is also the test that would have caught the Week 3 "values array" bug.
  test("combined filters: values stay in the same order as the conditions", async () => {
    mockListResults(3, [sampleRow]);

    await request(app).get("/api/properties?city=Irvine&minPrice=300000&beds=3&limit=5&offset=10");

    const [countSql, countValues] = pool.query.mock.calls[0];
    expect(countSql).toMatch(
      /LOWER\(TRIM\(L_City\)\) = \? AND L_SystemPrice >= \? AND L_Keyword2 >= \?/
    );
    expect(countValues).toEqual(["irvine", 300000, 3]);
    // The page query reuses the filter values, then adds limit and offset
    expect(pool.query.mock.calls[1][1]).toEqual(["irvine", 300000, 3, 5, 10]);
  });

  test.each([
    ["minPrice=abc"],
    ["maxPrice=-5"],
    ["limit=0"],
    ["limit=200"],
    ["limit=abc"],
    ["offset=-1"],
    ["beds=1.5"],
    ["baths=x"],
    ["zipcode=123"],
    ["city="],
    ["minPrice=900&maxPrice=100"],
  ])("returns 400 for %s and never queries the database", async (queryString) => {
    const res = await request(app).get(`/api/properties?${queryString}`);

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("Invalid query parameters");
    expect(res.body.details.length).toBeGreaterThan(0);
    expect(pool.query).not.toHaveBeenCalled();
  });

  test("returns 500 when the database fails", async () => {
    const spy = jest.spyOn(console, "error").mockImplementation(() => {});
    pool.query.mockRejectedValue(new Error("db down"));

    const res = await request(app).get("/api/properties");

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: "Internal server error" });
    spy.mockRestore();
  });
});

describe("GET /api/properties/:id", () => {
  test("returns the property", async () => {
    pool.query.mockResolvedValueOnce([[sampleRow]]);

    const res = await request(app).get("/api/properties/123");

    expect(res.status).toBe(200);
    expect(res.body).toEqual(sampleRow);
    expect(pool.query.mock.calls[0][1]).toEqual(["123"]);
  });

  test("returns 404 for an unknown id", async () => {
    pool.query.mockResolvedValueOnce([[]]);

    const res = await request(app).get("/api/properties/999");

    expect(res.status).toBe(404);
    expect(res.body.error).toMatch(/999/);
  });

  test.each([["bad$id"], ["a".repeat(51)], ["has.dot"]])(
    "returns 400 for the malformed id %s without querying",
    async (id) => {
      const res = await request(app).get(`/api/properties/${id}`);

      expect(res.status).toBe(400);
      expect(pool.query).not.toHaveBeenCalled();
    }
  );

  test("returns 500 when the database fails", async () => {
    const spy = jest.spyOn(console, "error").mockImplementation(() => {});
    pool.query.mockRejectedValue(new Error("db down"));

    const res = await request(app).get("/api/properties/123");

    expect(res.status).toBe(500);
    spy.mockRestore();
  });
});

describe("GET /api/properties/:id/openhouses", () => {
  const events = [
    { id: 1, L_ListingID: "123", OpenHouseDate: "2026-12-06", OH_StartTime: "10:00:00" },
    { id: 2, L_ListingID: "123", OpenHouseDate: "2026-12-06", OH_StartTime: "13:00:00" },
  ];

  test("returns the events, ordered by date and start time", async () => {
    pool.query
      .mockResolvedValueOnce([[{ L_ListingID: "123" }]]) // property exists
      .mockResolvedValueOnce([events]);

    const res = await request(app).get("/api/properties/123/openhouses");

    expect(res.status).toBe(200);
    expect(res.body).toEqual(events); // an array, so this did not hit the /:id route
    expect(pool.query.mock.calls[1][0]).toMatch(/ORDER BY OpenHouseDate, OH_StartTime/);
    expect(pool.query.mock.calls[1][1]).toEqual(["123"]);
  });

  test("returns an empty array (not an error) when the property has no open houses", async () => {
    pool.query
      .mockResolvedValueOnce([[{ L_ListingID: "123" }]])
      .mockResolvedValueOnce([[]]);

    const res = await request(app).get("/api/properties/123/openhouses");

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  test("returns 404 for an unknown property and skips the open house query", async () => {
    pool.query.mockResolvedValueOnce([[]]);

    const res = await request(app).get("/api/properties/999/openhouses");

    expect(res.status).toBe(404);
    expect(pool.query).toHaveBeenCalledTimes(1);
  });

  test("returns 400 for a malformed id", async () => {
    const res = await request(app).get("/api/properties/bad$id/openhouses");

    expect(res.status).toBe(400);
    expect(pool.query).not.toHaveBeenCalled();
  });

  test("returns 500 when the database fails", async () => {
    const spy = jest.spyOn(console, "error").mockImplementation(() => {});
    pool.query.mockRejectedValue(new Error("db down"));

    const res = await request(app).get("/api/properties/123/openhouses");

    expect(res.status).toBe(500);
    spy.mockRestore();
  });
});