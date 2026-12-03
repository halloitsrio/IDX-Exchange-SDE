const present = (v) => v !== null && v !== undefined && v !== "" && Number.isFinite(Number(v));

export default function PropertyMap({ lat, lng }) {
  if (!present(lat) || !present(lng)) return null; // only render with both coordinates

  const key = process.env.REACT_APP_GOOGLE_MAPS_API_KEY;
  if (!key) return <p className="status">Map unavailable (API key not configured).</p>;

  const src = `https://www.google.com/maps/embed/v1/place?key=${key}&q=${lat},${lng}&zoom=15`;
  const directions = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;

  return (
    <div className="map-wrap">
      <iframe title="Property location" src={src} loading="lazy" allowFullScreen referrerPolicy="no-referrer-when-downgrade" />
      <p>
        <a href={directions} target="_blank" rel="noopener noreferrer">Get Directions</a>
      </p>
    </div>
  );
}