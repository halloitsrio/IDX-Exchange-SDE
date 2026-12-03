import { useCallback, useSyncExternalStore } from "react";

const KEY = "favorites";
const listeners = new Set();
let cache = null;

function read() {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

function getSnapshot() {
  if (cache === null) cache = read();
  return cache;
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function write(next) {
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch (e) {
    // storage full or blocked
  }
  listeners.forEach((l) => l());
}

function slim(p) {
  return {
    id: p.id,
    L_ListingID: p.L_ListingID,
    L_Address: p.L_Address,
    L_City: p.L_City,
    L_State: p.L_State,
    L_Zip: p.L_Zip,
    L_SystemPrice: p.L_SystemPrice,
    beds: p.beds,
    baths: p.baths,
    sqft: p.sqft,
    L_Photos: p.L_Photos,
  };
}

export function resetFavoritesCache() {
  cache = null;
  listeners.forEach((l) => l());
}

export function useFavorites() {
  const favorites = useSyncExternalStore(subscribe, getSnapshot);

  const isFavorite = useCallback(
    (listingId) => favorites.some((p) => p.L_ListingID === listingId),
    [favorites]
  );

  const toggleFavorite = useCallback((property) => {
    const current = getSnapshot();
    const exists = current.some((p) => p.L_ListingID === property.L_ListingID);
    write(
      exists
        ? current.filter((p) => p.L_ListingID !== property.L_ListingID)
        : [...current, slim(property)]
    );
  }, []);

  return { favorites, count: favorites.length, isFavorite, toggleFavorite };
}