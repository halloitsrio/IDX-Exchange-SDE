async function request(url) {
  let res;
  try {
    res = await fetch(url);
  } catch (err) {
    // Network failure: no response at all (e.g. the server is off, or no connection).
    throw new Error("Cannot reach the server. Is the backend running?");
  }

  if (!res.ok) {
    let body = null;
    try {
      body = await res.json();
    } catch (e) {
      // Response wasn't JSON
    }

    if (body && body.error) {
      let message = body.error;
      if (Array.isArray(body.details)) message += ": " + body.details.join(", ");
      throw new Error(message);
    }

    if (res.status >= 500) {
      throw new Error("Cannot reach the server. Is the backend running?");
    }
    throw new Error(`Request failed with status ${res.status}`);
  }

  return res.json();
}

export function fetchProperties(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      query.append(key, value);
    }
  });
  const qs = query.toString();
  return request(`/api/properties${qs ? `?${qs}` : ""}`);
}

export function fetchPropertyDetail(id) {
  return request(`/api/properties/${encodeURIComponent(id)}`);
}

export function fetchOpenHouses(id) {
  return request(`/api/properties/${encodeURIComponent(id)}/openhouses`);
}