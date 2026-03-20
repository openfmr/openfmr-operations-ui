import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { completeSmartHandshake } from "../utils/fhirWrapper";
import type Client from "fhirclient/lib/Client";

/**
 * BillingView — Claims & Invoice Data Table
 *
 * Fetches Claim resources from the FHIR gateway using the authenticated
 * fhirclient. Maps the returned FHIR Bundle into a readable table showing:
 *   - Patient Name (resolved from Claim.patient.display)
 *   - Date (Claim.created)
 *   - Service (first item description from Claim.item[0].productOrService)
 *   - Total Amount (Claim.total.value + Claim.total.currency)
 *
 * FHIR Claim Bundle structure we expect:
 * {
 *   "resourceType": "Bundle",
 *   "type": "searchset",
 *   "entry": [{
 *     "resource": {
 *       "resourceType": "Claim",
 *       "id": "...",
 *       "patient": { "display": "John Doe" },
 *       "created": "2024-01-15",
 *       "item": [{
 *         "productOrService": {
 *           "text": "General Consultation"
 *         }
 *       }],
 *       "total": { "value": 150.00, "currency": "USD" }
 *     }
 *   }]
 * }
 */

interface ClaimRow {
  id: string;
  patientName: string;
  date: string;
  service: string;
  totalAmount: string;
}

function BillingView() {
  const [claims, setClaims] = useState<ClaimRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    completeSmartHandshake()
      .then(async (client: Client) => {
        await fetchClaims(client);
      })
      .catch((err) => {
        console.error("SMART handshake failed:", err);
        setError("Authentication failed. Please launch from the EHR.");
      })
      .finally(() => setLoading(false));
  }, []);

  /**
   * Fetch Claim resources and map them into table rows.
   * Uses GET /Claim which returns a FHIR Bundle of type "searchset".
   */
  async function fetchClaims(client: Client) {
    try {
      // The fhirclient .request() method sends an authenticated GET request
      // to the FHIR server. The access token is included automatically.
      const bundle = await client.request("Claim?_count=50&_sort=-created");

      // A FHIR Bundle wraps results in an "entry" array.
      // Each entry has a "resource" property containing the actual Claim.
      const entries = (bundle as BundleResponse)?.entry ?? [];

      const rows: ClaimRow[] = entries.map((entry) => {
        const claim = entry.resource;
        return {
          id: claim.id ?? "—",
          // Claim.patient.display — the human-readable patient name
          patientName: claim.patient?.display ?? "Unknown Patient",
          // Claim.created — the date the claim was created (ISO string)
          date: claim.created ?? "—",
          // Claim.item[0].productOrService.text — first line item description
          service: claim.item?.[0]?.productOrService?.text ?? "—",
          // Claim.total.value + currency — the total billed amount
          totalAmount: claim.total
            ? `${claim.total.currency ?? "USD"} ${(claim.total.value ?? 0).toFixed(2)}`
            : "—",
        };
      });

      setClaims(rows);
    } catch (err) {
      console.error("Failed to fetch Claims:", err);
      setError(`Failed to load claims: ${err instanceof Error ? err.message : "Unknown error"}`);
    }
  }

  // ── Loading ────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100">
        <div className="text-center">
          <div className="mx-auto mb-6 h-16 w-16 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
          <p className="text-lg font-medium text-gray-600">Loading claims…</p>
        </div>
      </div>
    );
  }

  // ── Error ──────────────────────────────────────────────────────────────────
  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-red-50 to-red-100 p-8">
        <div className="max-w-md rounded-2xl bg-white p-8 shadow-xl ring-1 ring-red-100">
          <h2 className="text-xl font-semibold text-red-800">Error</h2>
          <p className="mt-2 text-sm text-red-600">{error}</p>
          <Link to="/" className="mt-4 inline-block text-sm font-medium text-primary-600 hover:underline">← Back to Dashboard</Link>
        </div>
      </div>
    );
  }

  // ── Data Table ─────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <header className="border-b border-gray-200 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-6 py-4">
          <Link to="/" className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-600 hover:bg-primary-700 transition-colors">
            <svg className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
            </svg>
          </Link>
          <span className="text-lg font-semibold tracking-tight text-gray-800">Billing & Claims</span>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-10">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Claims Overview</h1>
            <p className="mt-1 text-sm text-gray-500">{claims.length} claim{claims.length !== 1 ? "s" : ""} found</p>
          </div>
        </div>

        {claims.length === 0 ? (
          <div className="rounded-2xl bg-white p-12 text-center shadow-sm ring-1 ring-gray-100">
            <svg className="mx-auto mb-4 h-12 w-12 text-gray-300" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0 1 15.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 0 1 3 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 0 0-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 0 1-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 0 0 3 15h-.75M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm3 0h.008v.008H18V10.5Zm-12 0h.008v.008H6V10.5Z" />
            </svg>
            <p className="text-gray-500">No claims found. Claims will appear here once submitted.</p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-gray-100">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">Claim ID</th>
                    <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">Patient</th>
                    <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">Date</th>
                    <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">Service</th>
                    <th className="px-6 py-3.5 text-right text-xs font-semibold uppercase tracking-wider text-gray-500">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {claims.map((claim) => (
                    <tr key={claim.id} className="transition-colors hover:bg-gray-50">
                      <td className="whitespace-nowrap px-6 py-4 text-sm font-mono text-gray-500">{claim.id}</td>
                      <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-gray-900">{claim.patientName}</td>
                      <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-600">{claim.date}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{claim.service}</td>
                      <td className="whitespace-nowrap px-6 py-4 text-right text-sm font-semibold text-gray-900">{claim.totalAmount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

// ── Types for the FHIR Bundle response ───────────────────────────────────────

interface BundleResponse {
  resourceType: string;
  type: string;
  entry?: Array<{
    resource: ClaimResource;
  }>;
}

interface ClaimResource {
  resourceType: string;
  id?: string;
  patient?: { display?: string };
  created?: string;
  item?: Array<{
    productOrService?: { text?: string };
  }>;
  total?: { value?: number; currency?: string };
}

export default BillingView;
