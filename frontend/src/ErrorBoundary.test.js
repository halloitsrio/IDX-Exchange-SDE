import { render, screen, fireEvent } from "@testing-library/react";
import ErrorBoundary from "./ErrorBoundary";

let shouldThrow = true;
function Maybe() {
  if (shouldThrow) throw new Error("boom");
  return <p>recovered</p>;
}

beforeEach(() => {
  shouldThrow = true;
  jest.spyOn(console, "error").mockImplementation(() => {}); // React logs caught errors
});
afterEach(() => console.error.mockRestore());

test("renders children when nothing throws", () => {
  shouldThrow = false;
  render(<ErrorBoundary><Maybe /></ErrorBoundary>);
  expect(screen.getByText("recovered")).toBeInTheDocument();
});

test("shows the recovery UI when a child throws", () => {
  render(<ErrorBoundary><Maybe /></ErrorBoundary>);
  expect(screen.getByRole("alert")).toHaveTextContent(/something went wrong/i);
  expect(screen.getByRole("button", { name: /try again/i })).toBeInTheDocument();
});

test("Try again re-renders the children once the problem is fixed", () => {
  render(<ErrorBoundary><Maybe /></ErrorBoundary>);
  shouldThrow = false;
  fireEvent.click(screen.getByRole("button", { name: /try again/i }));
  expect(screen.getByText("recovered")).toBeInTheDocument();
});