// Coordinates arrive as strings or numbers; both must be finite for a usable map.
const present = (v) => v !== null && v !== undefined && v !== "" && Number.isFinite(Number(v));

export default function PropertyMap({ lat, lng }) {
  // Only render when both coordinates exist, so we never embed a bogus location.
  if (!present(lat) || !present(lng)) return null;

  const key = process.env.REACT_APP_GOOGLE_MAPS_API_KEY;

  // With a key, use the official Maps Embed API. Without one, fall back to the
  // keyless embed URL, which is not an officially documented API and may change.
  const src = key
    ? `https://www.google.com/maps/embed/v1/place?key=${key}&q=${lat},${lng}&zoom=15`
    : `https://www.google.com/maps?q=${lat},${lng}&z=15&output=embed`;

  const directions = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;

  return (
    <div className="map-wrap">
      <iframe
        title="Property location"
        src={src}
        loading="lazy"
        allowFullScreen
        referrerPolicy="no-referrer-when-downgrade"
      />
      <p>
        <a href={directions} target="_blank" rel="noopener noreferrer">Get Directions</a>
      </p>
    </div>
  );
}