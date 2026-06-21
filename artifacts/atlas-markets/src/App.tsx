import { Route, Switch, Redirect } from "wouter";
import Shell from "@/pages/Shell";
import DashboardPage from "@/pages/DashboardPage";
import AssetPage from "@/pages/AssetPage";
import ResearchPage from "@/pages/ResearchPage";
import InsightsPage from "@/pages/InsightsPage";
import ScreenerPage from "@/pages/ScreenerPage";
import DiscoverPage from "@/pages/DiscoverPage";
import CalendarPage from "@/pages/CalendarPage";
import IpoPage from "@/pages/IpoPage";
import ReviewsPage from "@/pages/ReviewsPage";
import PricingPage from "@/pages/PricingPage";
import LoginPage from "@/pages/LoginPage";
import PortfolioPage from "@/pages/PortfolioPage";
import MacroPage from "@/pages/MacroPage";
import { useState, useEffect } from "react";
import { apiFetch } from "@/lib/apiFetch";

interface DashboardData {
  configured: boolean;
  indices: unknown[];
  hot: unknown[];
  losers: unknown[];
  active: unknown[];
  watchlist: unknown[];
  watchlistSource: "user" | "losers" | "default";
}

function DashboardRoute() {
  const [data, setData] = useState<DashboardData>({
    configured: false, indices: [], hot: [], losers: [], active: [], watchlist: [], watchlistSource: "default",
  });

  useEffect(() => {
    apiFetch("/api/dashboard")
      .then((r) => r.ok ? r.json() : null)
      .then((d) => { if (d) setData(d); })
      .catch(() => {});
  }, []);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return <DashboardPage data={data as any} />;
}

function AuthConfirm() {
  useEffect(() => {
    const hash = window.location.hash;
    if (hash) {
      const params = new URLSearchParams(hash.slice(1));
      const accessToken = params.get("access_token");
      if (accessToken) { window.location.href = "/"; return; }
    }
    window.location.href = "/login";
  }, []);
  return <div style={{ padding: 40, color: "var(--muted)", fontSize: 13 }}>Confirming…</div>;
}

export default function App() {
  return (
    <Switch>
      <Route path="/login" component={LoginPage} />
      <Route path="/pricing" component={PricingPage} />
      <Route path="/auth/confirm" component={AuthConfirm} />
      <Route>
        <Shell>
          <Switch>
            <Route path="/" component={DashboardRoute} />
            <Route path="/asset" component={AssetPage} />
            <Route path="/research" component={ResearchPage} />
            <Route path="/insights" component={InsightsPage} />
            <Route path="/screener" component={ScreenerPage} />
            <Route path="/discover" component={DiscoverPage} />
            <Route path="/calendar" component={CalendarPage} />
            <Route path="/ipo" component={IpoPage} />
            <Route path="/reviews" component={ReviewsPage} />
            <Route path="/portfolio" component={PortfolioPage} />
            <Route path="/macro" component={MacroPage} />
            <Route><Redirect to="/" /></Route>
          </Switch>
        </Shell>
      </Route>
    </Switch>
  );
}
