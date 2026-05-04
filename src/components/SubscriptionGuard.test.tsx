import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import SubscriptionGuard from "./SubscriptionGuard";

// Mock the subscription hook
const mockSub = vi.fn();
vi.mock("@/hooks/useSubscription", () => ({
  useSubscription: () => mockSub(),
}));

// Helper to render the guard at a given route
const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route
          path="*"
          element={
            <SubscriptionGuard>
              <div>PROTECTED_CONTENT</div>
            </SubscriptionGuard>
          }
        />
      </Routes>
    </MemoryRouter>
  );

describe("SubscriptionGuard", () => {
  beforeEach(() => {
    mockSub.mockReset();
  });

  it("shows loading spinner while subscription is loading", () => {
    mockSub.mockReturnValue({
      isPremium: false, loading: true, isExpired: false, hasPendingPayment: false,
    });
    const { container } = renderAt("/dashboard");
    expect(container.querySelector(".animate-spin")).toBeTruthy();
    expect(screen.queryByText("PROTECTED_CONTENT")).toBeNull();
  });

  it("renders children when user is premium (active)", () => {
    mockSub.mockReturnValue({
      isPremium: true, loading: false, isExpired: false, hasPendingPayment: false,
    });
    renderAt("/dashboard");
    expect(screen.getByText("PROTECTED_CONTENT")).toBeInTheDocument();
  });

  it("renders children when user is in active trial", () => {
    // isPremium is true during trial in the real hook
    mockSub.mockReturnValue({
      isPremium: true, loading: false, isExpired: false, hasPendingPayment: false,
    });
    renderAt("/today");
    expect(screen.getByText("PROTECTED_CONTENT")).toBeInTheDocument();
  });

  it.each([
    "/dashboard",
    "/today",
    "/stats",
    "/mock-test",
    "/flashcards",
    "/doubt-solver",
    "/bookmarks",
    "/my-exams",
  ])("blocks expired non-premium user on gated route %s", (route) => {
    mockSub.mockReturnValue({
      isPremium: false, loading: false, isExpired: true, hasPendingPayment: false,
    });
    renderAt(route);
    expect(screen.queryByText("PROTECTED_CONTENT")).toBeNull();
    expect(screen.getByText(/Trial Expired/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Upgrade to Premium/i })).toBeInTheDocument();
  });

  it("shows 'Premium Required' when not expired but not premium (e.g. cancelled)", () => {
    mockSub.mockReturnValue({
      isPremium: false, loading: false, isExpired: false, hasPendingPayment: false,
    });
    renderAt("/dashboard");
    expect(screen.queryByText("PROTECTED_CONTENT")).toBeNull();
    expect(screen.getByText(/Premium Required/i)).toBeInTheDocument();
  });

  it("shows 'Payment Under Review' when expired with pending payment", () => {
    mockSub.mockReturnValue({
      isPremium: false, loading: false, isExpired: true, hasPendingPayment: true,
    });
    renderAt("/dashboard");
    expect(screen.queryByText("PROTECTED_CONTENT")).toBeNull();
    expect(screen.getByText(/Payment Under Review/i)).toBeInTheDocument();
  });

  it.each([
    "/premium",
    "/premium/history",
    "/profile",
    "/contact",
    "/privacy-policy",
    "/terms",
    "/refund-policy",
    "/faq",
  ])("allows access to whitelisted route %s even when expired", (route) => {
    mockSub.mockReturnValue({
      isPremium: false, loading: false, isExpired: true, hasPendingPayment: false,
    });
    renderAt(route);
    expect(screen.getByText("PROTECTED_CONTENT")).toBeInTheDocument();
  });
});
