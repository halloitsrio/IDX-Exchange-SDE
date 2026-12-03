import { useNavigate } from "react-router-dom";
import PropertyImageCarousel from "./PropertyImageCarousel";

export default function PropertyCard({ property }) {
  const navigate = useNavigate();

  return (
    <div
      className="card clickable"
      onClick={() => navigate(`/property/${encodeURIComponent(property.L_ListingID)}`)}
    >
      <PropertyImageCarousel photos={property.L_Photos} alt={property.L_Address} />
      <div className="card-body">
        <h2>${Number(property.L_SystemPrice).toLocaleString()}</h2>
        <p>{property.L_Address}</p>
        <p>{property.L_City}, {property.L_State}</p>
        <p>
          {property.beds ?? "-"} bd | {property.baths ?? "-"} ba |{" "}
          {property.sqft ? Number(property.sqft).toLocaleString() : "-"} sqft
        </p>
      </div>
    </div>
  );
}