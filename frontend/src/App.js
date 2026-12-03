import { BrowserRouter, Routes, Route } from "react-router-dom";
import ListingsPage from "./ListingsPage";
import PropertyDetailPage from "./PropertyDetailPage";
import "./App.css";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<ListingsPage />} />
        <Route path="/property/:id" element={<PropertyDetailPage />} />
        <Route path="*" element={<p className="status">Page not found.</p>} />
      </Routes>
    </BrowserRouter>
  );
}