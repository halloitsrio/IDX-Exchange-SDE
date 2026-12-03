import PropertyCard from "../components/PropertyCard";
import { useFavorites } from "../hooks/useFavorites";

export default function FavoritesPage() {
  const { favorites, count } = useFavorites();

  return (
    <div className="listings">
      <h1>Favorites</h1>
      {count === 0 ? (
        <p className="status">No favorites yet. Click the heart on a listing to save it.</p>
      ) : (
        <>
          <p>{count} saved {count === 1 ? "property" : "properties"}</p>
          <div className="grid">
            {favorites.map((p) => <PropertyCard key={p.L_ListingID} property={p} />)}
          </div>
        </>
      )}
    </div>
  );
}