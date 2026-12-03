import { renderHook, act } from "@testing-library/react";
import { useFavorites, resetFavoritesCache } from "./useFavorites";

const home = { id: 1, L_ListingID: "111", L_Address: "1 Main St", L_City: "Irvine", L_State: "CA", L_SystemPrice: 500000 };

beforeEach(() => {
  localStorage.clear();
  resetFavoritesCache();
});

test("starts empty", () => {
  const { result } = renderHook(() => useFavorites());
  expect(result.current.count).toBe(0);
  expect(result.current.isFavorite("111")).toBe(false);
});

test("toggleFavorite adds, then removes", () => {
  const { result } = renderHook(() => useFavorites());
  act(() => result.current.toggleFavorite(home));
  expect(result.current.isFavorite("111")).toBe(true);
  expect(result.current.count).toBe(1);
  act(() => result.current.toggleFavorite(home));
  expect(result.current.isFavorite("111")).toBe(false);
  expect(result.current.count).toBe(0);
});

test("persists in localStorage and survives a reload", () => {
  const { result } = renderHook(() => useFavorites());
  act(() => result.current.toggleFavorite(home));
  expect(JSON.parse(localStorage.getItem("favorites"))).toHaveLength(1);

  resetFavoritesCache(); // simulates a page refresh
  const { result: after } = renderHook(() => useFavorites());
  expect(after.current.isFavorite("111")).toBe(true);
});

test("ignores corrupted localStorage data", () => {
  localStorage.setItem("favorites", "not json");
  resetFavoritesCache();
  const { result } = renderHook(() => useFavorites());
  expect(result.current.count).toBe(0);
});