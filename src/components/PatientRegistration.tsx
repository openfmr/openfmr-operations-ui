import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { completeSmartHandshake } from "../utils/fhirWrapper";
import type Client from "fhirclient/lib/Client";

/**
 * PatientRegistration — New Patient Intake Form
 *
 * Constructs a FHIR R4 Patient JSON and POSTs it via the authenticated
 * fhirclient to the FHIR gateway (OpenHIM → Client Registry).
 *
 * FHIR Patient mapping:
 *   name[].family    ← Last Name
 *   name[].given[]   ← First Name
 *   birthDate        ← Date of Birth (YYYY-MM-DD)
 *   gender           ← male | female | other | unknown
 *   identifier[]     ← National ID (system: urn:oid:national-id)
 *   telecom[]        ← Phone (system: phone, use: mobile)
 */

interface FormData {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: string;
  nationalId: string;
  phoneNumber: string;
}

type SubmitStatus = "idle" | "submitting" | "success" | "error";

function PatientRegistration() {
  const [client, setClient] = useState<Client | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [form, setForm] = useState<FormData>({
    firstName: "", lastName: "", dateOfBirth: "", gender: "", nationalId: "", phoneNumber: "",
  });
  const [submitStatus, setSubmitStatus] = useState<SubmitStatus>("idle");
  const [submitMessage, setSubmitMessage] = useState("");

  useEffect(() => {
    completeSmartHandshake()
      .then((c) => setClient(c))
      .catch((err) => {
        console.error("SMART handshake failed:", err);
        setAuthError("Authentication failed. Please launch from the EHR.");
      })
      .finally(() => setLoading(false));
  }, []);

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!client) { setSubmitStatus("error"); setSubmitMessage("Not authenticated."); return; }
    setSubmitStatus("submitting");

    // Construct the FHIR Patient resource — each field maps directly to the
    // FHIR R4 Patient schema. See: https://hl7.org/fhir/R4/patient.html
    const patientResource = {
      resourceType: "Patient" as const,
      name: [{ use: "official" as const, family: form.lastName, given: [form.firstName] }],
      birthDate: form.dateOfBirth,
      gender: form.gender as "male" | "female" | "other" | "unknown",
      identifier: form.nationalId ? [{ system: "urn:oid:national-id", value: form.nationalId }] : [],
      telecom: form.phoneNumber ? [{ system: "phone" as const, value: form.phoneNumber, use: "mobile" as const }] : [],
    };

    try {
      const result = await client.request({
        url: "Patient",
        method: "POST",
        body: JSON.stringify(patientResource),
        headers: { "Content-Type": "application/fhir+json" },
      });
      setSubmitStatus("success");
      setSubmitMessage(`Patient registered. ID: ${(result as { id?: string })?.id ?? "created"}`);
      setForm({ firstName: "", lastName: "", dateOfBirth: "", gender: "", nationalId: "", phoneNumber: "" });
    } catch (err) {
      console.error("Failed to create Patient:", err);
      setSubmitStatus("error");
      setSubmitMessage(`Registration failed: ${err instanceof Error ? err.message : "Unknown error"}`);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100">
        <div className="mx-auto h-16 w-16 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
      </div>
    );
  }

  if (authError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-red-50 to-red-100 p-8">
        <div className="max-w-md rounded-2xl bg-white p-8 shadow-xl ring-1 ring-red-100">
          <h2 className="text-xl font-semibold text-red-800">Authentication Error</h2>
          <p className="mt-2 text-sm text-red-600">{authError}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <header className="border-b border-gray-200 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-6 py-4">
          <Link to="/" className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-600 hover:bg-primary-700 transition-colors">
            <svg className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
            </svg>
          </Link>
          <span className="text-lg font-semibold tracking-tight text-gray-800">Patient Registration</span>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-6 py-10">
        <div className="rounded-2xl bg-white p-8 shadow-sm ring-1 ring-gray-100">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-gray-900">Register New Patient</h1>
            <p className="mt-1 text-sm text-gray-500">Enter demographics to create a record in the Client Registry.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Name */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="firstName" className="mb-1 block text-sm font-medium text-gray-700">First Name <span className="text-red-500">*</span></label>
                <input id="firstName" name="firstName" type="text" required value={form.firstName} onChange={handleChange} placeholder="e.g. John" className="block w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200" />
              </div>
              <div>
                <label htmlFor="lastName" className="mb-1 block text-sm font-medium text-gray-700">Last Name <span className="text-red-500">*</span></label>
                <input id="lastName" name="lastName" type="text" required value={form.lastName} onChange={handleChange} placeholder="e.g. Doe" className="block w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200" />
              </div>
            </div>

            {/* DOB & Gender */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="dateOfBirth" className="mb-1 block text-sm font-medium text-gray-700">Date of Birth <span className="text-red-500">*</span></label>
                <input id="dateOfBirth" name="dateOfBirth" type="date" required value={form.dateOfBirth} onChange={handleChange} className="block w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200" />
              </div>
              <div>
                <label htmlFor="gender" className="mb-1 block text-sm font-medium text-gray-700">Gender <span className="text-red-500">*</span></label>
                <select id="gender" name="gender" required value={form.gender} onChange={handleChange} className="block w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200">
                  <option value="">Select gender</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                  <option value="unknown">Unknown</option>
                </select>
              </div>
            </div>

            {/* National ID & Phone */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="nationalId" className="mb-1 block text-sm font-medium text-gray-700">National ID</label>
                <input id="nationalId" name="nationalId" type="text" value={form.nationalId} onChange={handleChange} placeholder="e.g. 12345678" className="block w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200" />
              </div>
              <div>
                <label htmlFor="phoneNumber" className="mb-1 block text-sm font-medium text-gray-700">Phone Number</label>
                <input id="phoneNumber" name="phoneNumber" type="tel" value={form.phoneNumber} onChange={handleChange} placeholder="e.g. +977-9800000000" className="block w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200" />
              </div>
            </div>

            {/* Status banners */}
            {submitStatus === "success" && (
              <div className="flex items-center gap-3 rounded-lg bg-green-50 p-4 ring-1 ring-green-200">
                <svg className="h-5 w-5 shrink-0 text-green-600" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" /></svg>
                <p className="text-sm font-medium text-green-800">{submitMessage}</p>
              </div>
            )}
            {submitStatus === "error" && (
              <div className="flex items-center gap-3 rounded-lg bg-red-50 p-4 ring-1 ring-red-200">
                <svg className="h-5 w-5 shrink-0 text-red-600" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" /></svg>
                <p className="text-sm font-medium text-red-800">{submitMessage}</p>
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <Link to="/" className="rounded-lg px-5 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-100 transition-colors">Cancel</Link>
              <button type="submit" disabled={submitStatus === "submitting"} className="inline-flex items-center gap-2 rounded-lg bg-primary-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-300 disabled:opacity-60 disabled:cursor-not-allowed transition-all">
                {submitStatus === "submitting" ? (
                  <><div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />Registering…</>
                ) : (
                  <><svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" /></svg>Register Patient</>
                )}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}

export default PatientRegistration;
