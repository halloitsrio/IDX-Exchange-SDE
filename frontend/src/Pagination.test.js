import { render, screen, fireEvent } from "@testing-library/react";
import Pagination, { getPageNumbers } from "./Pagination";

test("first page: Previous is disabled, Next is enabled", () => {
  render(<Pagination currentPage={1} totalPages={10} onPageChange={jest.fn()} />);
  expect(screen.getByRole("button", { name: /previous/i })).toBeDisabled();
  expect(screen.getByRole("button", { name: /next/i })).toBeEnabled();
});

test("last page: Next is disabled, Previous is enabled", () => {
  render(<Pagination currentPage={10} totalPages={10} onPageChange={jest.fn()} />);
  expect(screen.getByRole("button", { name: /next/i })).toBeDisabled();
  expect(screen.getByRole("button", { name: /previous/i })).toBeEnabled();
});

test("middle page: shows 1 ... 11 12 13 ... 24 and marks 12 active", () => {
  render(<Pagination currentPage={12} totalPages={24} onPageChange={jest.fn()} />);
  [1, 11, 12, 13, 24].forEach((n) =>
    expect(screen.getByRole("button", { name: String(n) })).toBeInTheDocument()
  );
  expect(screen.getByRole("button", { name: "12" })).toHaveAttribute("aria-current", "page");
  expect(screen.getAllByText("...")).toHaveLength(2);
});


test("Previous and Next move one page", () => {
  const onPageChange = jest.fn();
  render(<Pagination currentPage={5} totalPages={10} onPageChange={onPageChange} />);
  fireEvent.click(screen.getByRole("button", { name: /next/i }));
  fireEvent.click(screen.getByRole("button", { name: /previous/i }));
  expect(onPageChange).toHaveBeenNthCalledWith(1, 6);
  expect(onPageChange).toHaveBeenNthCalledWith(2, 4);
});

test("is hidden when there is only one page", () => {
  const { container } = render(
    <Pagination currentPage={1} totalPages={1} onPageChange={jest.fn()} />
  );
  expect(container).toBeEmptyDOMElement();
});

test("Debug Challenge", () => {
  for (let total = 1; total <= 30; total++) {
    for (let current = 1; current <= total; current++) {
      const numbers = getPageNumbers(current, total).filter((p) => typeof p === "number");
      expect(new Set(numbers).size).toBe(numbers.length);
      expect(numbers).toEqual([...numbers].sort((a, b) => a - b));
      expect(numbers[numbers.length - 1]).toBe(total);
    }
  }
});