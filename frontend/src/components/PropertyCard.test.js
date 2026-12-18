import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import PropertyCard from "./PropertyCard";
import { resetFavoritesCache } from "../hooks/useFavorites";

const home = {
  id: 1,
  L_ListingID: "111",
  L_Address: "1 Main St",
  L_City: "Irvine",
  L_State: "CA",
  L_SystemPrice: 500000,
  beds: 3,
  baths: "2.5",
  sqft: 1850,
  L_Photos: JSON.stringify(["https://example.com/a.jpg", "https://example.com/b.jpg"]),
};

// MemoryRouter lets us check navigation without a real browser URL.
function renderCard(property = home) {
  return render(
    <MemoryRouter initialEntries={["/"]}>
      <Routes>
        <Route path="/" element={<PropertyCard property={property} />} />
        <Route path="/property/:id" element={<p>DETAIL PAGE</p>} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  localStorage.clear();
  resetFavoritesCache();
});

test("renders the property data", () => {
  renderCard();
  expect(screen.getByText("$500,000")).toBeInTheDocument();
  expect(screen.getByText("1 Main St")).toBeInTheDocument();
  expect(screen.getByText("Irvine, CA")).toBeInTheDocument();
  expect(screen.getByText("3 bd | 2.5 ba | 1,850 sqft")).toBeInTheDocument();
});

test("shows the first photo parsed from L_Photos", () => {
  renderCard();
  expect(screen.getByRole("img", { name: "1 Main St" })).toHaveAttribute(
    "src",
    "https://example.com/a.jpg"
  );
});

test("shows a placeholder when there are no photos", () => {
  renderCard({ ...home, L_Photos: null });
  expect(screen.getByText("No photo")).toBeInTheDocument();
});

test("shows dashes for missing beds, baths, and sqft", () => {
  renderCard({ ...home, beds: null, baths: null, sqft: null });
  expect(screen.getByText("- bd | - ba | - sqft")).toBeInTheDocument();
});

test("clicking the card navigates to the detail page", () => {
  renderCard();
  fireEvent.click(screen.getByText("1 Main St"));
  expect(screen.getByText("DETAIL PAGE")).toBeInTheDocument();
});

test("clicking the heart favorites without navigating", () => {
  renderCard();
  fireEvent.click(screen.getByRole("button", { name: /add to favorites/i }));
  expect(screen.queryByText("DETAIL PAGE")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: /remove from favorites/i })).toHaveAttribute(
    "aria-pressed",
    "true"
  );
});