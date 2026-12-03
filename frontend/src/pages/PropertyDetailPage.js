import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { fetchPropertyDetail, fetchOpenHouses } from "../api/client";
import PropertyImageGallery from "../components/PropertyImageGallery";
import PropertyMap from "../components/PropertyMap";
import OpenHouses from "../components/OpenHouses";

export default function PropertyDetailPage() {
  const { id } = useParams();
  const [property, setProperty] = useState(null);
  const [openHouses, setOpenHouses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const p = await fetchPropertyDetail(id);
        if (cancelled) return;
        setProperty(p);
        try {
          const oh = await fetchOpenHouses(id);
          if (!cancelled) setOpenHouses(oh);
        } catch (e) {
          if (!cancelled) setOpenHouses([]); // open houses failing shouldn't break the page
        }
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => { cancelled = true; };
  }, [id]);

  if (loading) return <div className="detail"><p className="status">Loading property...</p></div>;

  if (error) {
    return (
      <div className="detail">
        <Link to="/" className="back">← Back to listings</Link>
        <p className="status error">Error: {error}</p>
      </div>
    );
  }

  const p = property;
  const address = `${p.L_Address}, ${p.L_City}, ${p.L_State} ${p.L_Zip}`;
  const details = [
    ["Listing ID", p.L_ListingID],
    ["Status", p.L_Status],
    ["Type", p.L_Type_],
    ["Subdivision", p.SubdivisionName],
    ["Lot size (acres)", p.LotSizeAcres],
    ["Days on market", p.DaysOnMarket],
  ].filter(([, v]) => v !== null && v !== undefined && v !== "");

  return (
    <div className="detail">
      <Link to="/" className="back">← Back to listings</Link>

      <PropertyImageGallery key={p.L_ListingID} photos={p.L_Photos} alt={address} />

      <h1>${Number(p.L_SystemPrice).toLocaleString()}</h1>
      <p>{address}</p>

      <div className="stats">
        <div><strong>{p.L_Keyword2 ?? "-"}</strong><span>beds</span></div>
        <div><strong>{p.LM_Dec_3 ?? "-"}</strong><span>baths</span></div>
        <div><strong>{p.LM_Int2_3 ? Number(p.LM_Int2_3).toLocaleString() : "-"}</strong><span>sqft</span></div>
        <div><strong>{p.YearBuilt ?? "-"}</strong><span>year built</span></div>
      </div>

      {p.L_Remarks && (<><h2>Description</h2><p>{p.L_Remarks}</p></>)}

      <h2>Property details</h2>
      <div className="detail-grid">
        {details.map(([label, value]) => (
          <div key={label}><strong>{label}:</strong> {String(value)}</div>
        ))}
      </div>

      <h2>Location</h2>
      <PropertyMap lat={p.LMD_MP_Latitude} lng={p.LMD_MP_Longitude} />

      <h2>Open houses</h2>
      <OpenHouses events={openHouses} />
    </div>
  );
}