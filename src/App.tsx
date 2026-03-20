import { Routes, Route } from "react-router-dom";
import Launch from "./components/Launch";
import OperationsDashboard from "./components/OperationsDashboard";
import PatientRegistration from "./components/PatientRegistration";
import BillingView from "./components/BillingView";

/**
 * App — Root Component & Route Definitions
 *
 * Four routes power the Operations UI:
 *
 *  1. /launch    → The EHR (or Keycloak) redirects the user here to kick off
 *                  the OAuth2 authorization code flow. The <Launch /> component
 *                  immediately calls FHIR.oauth2.authorize().
 *
 *  2. /          → After the IdP grants an authorization code and the browser
 *                  is redirected back here, the <OperationsDashboard /> calls
 *                  FHIR.oauth2.ready() to obtain an authenticated FHIR client
 *                  and displays navigation to admin workflows.
 *
 *  3. /register  → Patient registration form. Constructs a FHIR Patient
 *                  resource and POSTs it to the Client Registry via OpenHIM.
 *
 *  4. /billing   → Billing & Claims view. Fetches Claim resources from the
 *                  FHIR gateway and renders them in a data table.
 */
function App() {
  return (
    <Routes>
      <Route path="/launch" element={<Launch />} />
      <Route path="/" element={<OperationsDashboard />} />
      <Route path="/register" element={<PatientRegistration />} />
      <Route path="/billing" element={<BillingView />} />
    </Routes>
  );
}

export default App;
