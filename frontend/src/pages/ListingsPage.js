import { useEffect, useState } from "react";
import { fetchProperties } from "../api/client";
import PropertyCard from "../components/PropertyCard";
import PropertyFilters from "../components/PropertyFilters";
import Pagination from "../components/Pagination";

export default function ListingsPage() {
  const [filters, setFilters] = useState({});
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(20);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    const offset = (currentPage - 1) * itemsPerPage;

    fetchProperties({ ...filters, limit: itemsPerPage, offset })
      .then((result) => { if (!cancelled) setData(result); })
      .catch((err) => { if (!cancelled) setError(err.message); })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [filters, currentPage, itemsPerPage]);

  function handleSearch(newFilters) {
    setFilters(newFilters);
    setCurrentPage(1);
  }

  function handleClear() {
    setFilters({});
    setCurrentPage(1);
  }

  function handlePageChange(page) {
    setCurrentPage(page);
    window.scrollTo(0, 0);
  }

  let content;
  if (loading) {
    content = <p className="status">Loading properties...</p>;
  } else if (error) {
    content = <p className="status error">Error: {error}</p>;
  } else if (data.results.length === 0) {
    content = (
      <p className="status">
        No properties found. Try removing a filter or widening your price range.
      </p>
    );
  } else {
    const start = (currentPage - 1) * itemsPerPage + 1;
    const end = start + data.results.length - 1;
    const totalPages = Math.ceil(data.total / itemsPerPage);

    content = (
      <>
        <p>Showing {start}-{end} of {data.total} properties</p>
        <div className="grid">
          {data.results.map((p) => <PropertyCard key={p.id} property={p} />)}
        </div>
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={handlePageChange}
        />
      </>
    );
  }

  return (
    <div className="listings">
      <h1>Properties</h1>
      <PropertyFilters onSearch={handleSearch} onClear={handleClear} />
      {content}
    </div>
  );
}