import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { completeSmartHandshake, logout } from "../utils/fhirWrapper";
import type Client from "fhirclient/lib/Client";
import type { fhirclient } from "fhirclient/lib/types";

/**
 * OperationsDashboard — Main Navigation Hub
 *
 * This component is rendered on the "/" route. When the IdP redirects back
 * here after successful authentication, the URL contains an authorization
 * code. On mount, we call FHIR.oauth2.ready() which:
 *
 *   1. Reads the authorization code from the current URL
 *   2. Exchanges it for an access token (POST to the token endpoint)
 *   3. Returns a fully authenticated FHIR Client instance
 *
 * Once authenticated, we display a navigational grid with high-contrast
 * buttons linking to the key administrative workflows:
 *   - Register Patient  → /register
 *   - Daily Roster      → (placeholder for future Encounter schedule view)
 *   - Billing & Claims  → /billing
 */

/** Quick statistics card data */
interface StatCard {
  label: string;
  value: string;
  icon: React.ReactNode;
  color: string;
}

function OperationsDashboard() {
  const [client, setClient] = useState<Client | null>(null);
  const [user, setUser] = useState<fhirclient.FHIR.Resource | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    completeSmartHandshake()
      .then(async (fhirClient) => {
        setClient(fhirClient);

        // Attempt to read the logged-in user (a Practitioner resource)
        try {
          const userResource = await fhirClient.user.read();
          setUser(userResource);
        } catch {
          // fhirUser scope may not be available — degrade gracefully
          console.warn(
            "Could not fetch user resource — fhirUser scope may be missing."
          );
        }
      })
      .catch((err) => {
        console.error("SMART handshake failed:", err);
        setError(
          "Failed to complete the SMART on FHIR handshake. " +
            "Please ensure you launched this application from your EHR system."
        );
      })
      .finally(() => setLoading(false));
  }, []);

  // We store the client so child components accessed via navigation can
  // potentially retrieve it from sessionStorage (fhirclient persists it).
  // For now, just confirm we are authenticated.
  void client;

  // ── Loading State ──────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100">
        <div className="text-center">
          <div className="mx-auto mb-6 h-16 w-16 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
          <p className="text-lg font-medium text-gray-600">
            Completing secure handshake…
          </p>
          <p className="mt-1 text-sm text-gray-400">
            Exchanging authorization code for access token
          </p>
        </div>
      </div>
    );
  }

  // ── Error State ────────────────────────────────────────────────────────────
  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-red-50 to-red-100 p-8">
        <div className="max-w-md rounded-2xl bg-white p-8 shadow-xl ring-1 ring-red-100">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-100">
            <svg
              className="h-6 w-6 text-red-600"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2}
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z"
              />
            </svg>
          </div>
          <h2 className="text-xl font-semibold text-red-800">
            Authentication Error
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-red-600">{error}</p>
        </div>
      </div>
    );
  }

  // ── Authenticated State ────────────────────────────────────────────────────

  const userName = user ? getUserName(user) : "Operator";

  /** Quick-glance stat cards for the dashboard header */
  const stats: StatCard[] = [
    {
      label: "Today's Registrations",
      value: "—",
      icon: (
        <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 0 0 3.741-.479 3 3 0 0 0-4.682-2.72m.94 3.198.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0 1 12 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 0 1 6 18.719m12 0a5.971 5.971 0 0 0-.941-3.197m0 0A5.995 5.995 0 0 0 12 12.75a5.995 5.995 0 0 0-5.058 2.772m0 0a3 3 0 0 0-4.681 2.72 8.986 8.986 0 0 0 3.74.477m.94-3.197a5.971 5.971 0 0 0-.94 3.197M15 6.75a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm6 3a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0Zm-13.5 0a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0Z" />
        </svg>
      ),
      color: "bg-primary-50 text-primary-600",
    },
    {
      label: "Pending Encounters",
      value: "—",
      icon: (
        <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
        </svg>
      ),
      color: "bg-amber-50 text-amber-600",
    },
    {
      label: "Outstanding Claims",
      value: "—",
      icon: (
        <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0 1 15.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 0 1 3 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 0 0-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 0 1-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 0 0 3 15h-.75M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm3 0h.008v.008H18V10.5Zm-12 0h.008v.008H6V10.5Z" />
        </svg>
      ),
      color: "bg-accent-50 text-accent-600",
    },
  ];

  /** Navigation cards for the main workflow grid */
  const navCards = [
    {
      title: "Register Patient",
      description:
        "Create a new Patient resource in the Client Registry. Capture demographics, national ID, and contact information.",
      href: "/register",
      icon: (
        <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 7.5v3m0 0v3m0-3h3m-3 0h-3m-2.25-4.125a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0ZM4 19.235v-.11a6.375 6.375 0 0 1 12.75 0v.109A12.318 12.318 0 0 1 10.374 21c-2.331 0-4.512-.645-6.374-1.766Z" />
        </svg>
      ),
      gradient: "from-primary-500 to-primary-700",
    },
    {
      title: "Daily Roster",
      description:
        "View today's scheduled Encounters and patient check-in queue. Track waiting times and appointment status.",
      href: "/",
      icon: (
        <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5" />
        </svg>
      ),
      gradient: "from-amber-500 to-amber-700",
    },
    {
      title: "Billing & Claims",
      description:
        "Review submitted Claims and Invoices. View patient billing history, service line items, and total amounts.",
      href: "/billing",
      icon: (
        <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0 1 15.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 0 1 3 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 0 0-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 0 1-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 0 0 3 15h-.75M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm3 0h.008v.008H18V10.5Zm-12 0h.008v.008H6V10.5Z" />
        </svg>
      ),
      gradient: "from-accent-500 to-accent-700",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* ── Top Navigation Bar ────────────────────────────────────────────── */}
      <header className="border-b border-gray-200 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-600">
              <span className="text-lg font-bold text-white">O</span>
            </div>
            <span className="text-lg font-semibold tracking-tight text-gray-800">
              OpenFMR{" "}
              <span className="font-normal text-gray-400">Operations</span>
            </span>
          </div>

          <div className="flex items-center gap-3 text-sm text-gray-500">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-100 text-primary-700">
              <svg
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0"
                />
              </svg>
            </div>
            <span className="font-medium text-gray-700">{userName}</span>
            <button
              onClick={logout}
              className="ml-2 flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-500 transition-all hover:border-red-200 hover:bg-red-50 hover:text-red-600"
              title="Sign out"
            >
              <svg
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15m3 0 3-3m0 0-3-3m3 3H9"
                />
              </svg>
              Sign out
            </button>
          </div>
        </div>
      </header>

      {/* ── Main Content ──────────────────────────────────────────────────── */}
      <main className="mx-auto max-w-7xl px-6 py-10">
        {/* Greeting */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">
            Welcome back, {userName}
          </h1>
          <p className="mt-1 text-gray-500">
            Manage patient registrations, daily rosters, and billing from one
            place.
          </p>
        </div>

        {/* ── Quick Stats Row ─────────────────────────────────────────────── */}
        <div className="mb-10 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="flex items-center gap-4 rounded-xl bg-white p-5 shadow-sm ring-1 ring-gray-100 transition-shadow hover:shadow-md"
            >
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-lg ${stat.color}`}
              >
                {stat.icon}
              </div>
              <div>
                <p className="text-2xl font-semibold text-gray-900">
                  {stat.value}
                </p>
                <p className="text-sm text-gray-500">{stat.label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* ── Navigation Cards ────────────────────────────────────────────── */}
        <h2 className="mb-4 text-lg font-semibold text-gray-700">
          Quick Actions
        </h2>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {navCards.map((card) => (
            <Link
              key={card.title}
              to={card.href}
              className="group relative overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-gray-100 transition-all hover:-translate-y-1 hover:shadow-lg"
            >
              {/* Gradient accent bar at top */}
              <div
                className={`h-2 bg-gradient-to-r ${card.gradient}`}
              />

              <div className="p-6">
                <div
                  className={`mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br ${card.gradient} text-white shadow-md transition-transform group-hover:scale-110`}
                >
                  {card.icon}
                </div>

                <h3 className="text-lg font-semibold text-gray-900">
                  {card.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-500">
                  {card.description}
                </p>

                {/* Hover arrow indicator */}
                <div className="mt-4 flex items-center gap-1 text-sm font-medium text-primary-600 opacity-0 transition-opacity group-hover:opacity-100">
                  Open
                  <svg
                    className="h-4 w-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={2}
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3"
                    />
                  </svg>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}

// ── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Extract a human-readable name from a FHIR resource (Practitioner, Person, etc.).
 * Falls back through the HumanName array looking for an "official" name.
 */
function getUserName(resource: fhirclient.FHIR.Resource): string {
  const names = (resource as Record<string, unknown>)?.name as
    | Array<{ use?: string; given?: string[]; family?: string; text?: string }>
    | undefined;

  if (!names || names.length === 0) return "Operator";

  // Prefer the official name, fall back to the first entry
  const official = names.find((n) => n.use === "official") ?? names[0];

  if (official.text) return official.text;

  const given = official.given?.join(" ") ?? "";
  const family = official.family ?? "";
  return `${given} ${family}`.trim() || "Operator";
}

export default OperationsDashboard;
