import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import PropertyCard from "./PropertyCard";
import { resetFavoritesCache } from "../hooks/useFavorites";

const home = { id: 1, L_ListingID: "111", L_Address: "1 Main St", L_City: "Irvine", L_State: "CA", L_SystemPrice: 500000 };

beforeEach(() => {
  localStorage.clear();
  resetFavoritesCache();
});

test("heart toggles without navigating; clicking the card navigates", () => {
  render(
    <MemoryRouter initialEntries={["/"]}>
      <Routes>
        <Route path="/" element={<PropertyCard property={home} />} />
        <Route path="/property/:id" element={<p>DETAIL PAGE</p>} />
      </Routes>
    </MemoryRouter>
  );

  fireEvent.click(screen.getByRole("button", { name: /add to favorites/i }));
  expect(screen.queryByText("DETAIL PAGE")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: /remove from favorites/i }))
    .toHaveAttribute("aria-pressed", "true");

  fireEvent.click(screen.getByText("1 Main St"));
  expect(screen.getByText("DETAIL PAGE")).toBeInTheDocument();
});