import { BrowserRouter, Routes, Route } from "react-router-dom";
import ListingsPage from "./ListingsPage";
import PropertyDetailPage from "./PropertyDetailPage";
import FavoritesPage from "./FavoritesPage";
import NavBar from "./NavBar";
import ErrorBoundary from "./ErrorBoundary";
import "./App.css";

export default function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <NavBar />
      <ErrorBoundary>
        <Routes>
          <Route path="/" element={<ListingsPage />} />
          <Route path="/property/:id" element={<PropertyDetailPage />} />
          <Route path="/favorites" element={<FavoritesPage />} />
          <Route path="*" element={<p className="status">Page not found.</p>} />
        </Routes>
      </ErrorBoundary>
    </BrowserRouter>
  );
}