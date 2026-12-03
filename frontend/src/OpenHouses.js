function getRemarks(raw) {
  try {
    let data = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (typeof data === "string") data = JSON.parse(data);
    const r = data && data.OpenHouseRemarks;
    return typeof r === "string" && r.trim() ? r.trim() : null;
  } catch (e) {
    return null;
  }
}

function formatDate(value) {
  const d = new Date(value);
  if (isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" });
}

function formatTime(t) {
  if (!t) return "";
  const [h, m] = String(t).split(":").map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

export default function OpenHouses({ events }) {
  if (!events || events.length === 0) return <p>No open houses scheduled</p>;

  return (
    <div>
      {events.map((oh) => {
        const remarks = getRemarks(oh.all_data);
        return (
          <div className="open-house" key={oh.id}>
            <strong>{formatDate(oh.OpenHouseDate)}</strong>
            <div>{formatTime(oh.OH_StartTime)} – {formatTime(oh.OH_EndTime)}</div>
            {remarks && <p>{remarks}</p>}
          </div>
        );
      })}
    </div>
  );
}