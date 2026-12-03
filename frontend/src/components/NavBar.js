import { NavLink } from "react-router-dom";
import { useFavorites } from "../hooks/useFavorites";

export default function NavBar() {
  const { count } = useFavorites();
  return (
    <nav className="navbar" aria-label="Main">
      <NavLink to="/" end>All listings</NavLink>
      <NavLink to="/favorites">Favorites ({count})</NavLink>
    </nav>
  );
}