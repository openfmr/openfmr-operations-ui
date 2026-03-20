import { useEffect } from "react";
import { initSmartLaunch } from "../utils/fhirWrapper";

/**
 * Launch Component — SMART on FHIR OAuth2 Entry Point
 *
 * This is the first page the user sees when an EHR or Identity Provider
 * (e.g., Keycloak) initiates a SMART launch. It renders a brief loading
 * indicator and immediately kicks off the OAuth2 authorization redirect.
 *
 * Flow:
 *  1. The EHR navigates the user to  /launch?iss=<fhirServerUrl>&launch=<token>
 *  2. This component mounts and calls FHIR.oauth2.authorize()
 *  3. The browser is redirected to the IdP's authorization endpoint
 *  4. The user authenticates (or is silently authorized via SSO)
 *  5. The IdP redirects back to the app at / with an authorization code
 *  6. The <OperationsDashboard /> component picks up from there
 */
function Launch() {
  useEffect(() => {
    // Kick off the SMART authorization redirect.
    // This call does NOT resolve normally — it triggers a full-page redirect.
    // If it rejects, something is misconfigured (bad ISS, unreachable server, etc.).
    initSmartLaunch().catch((error) => {
      console.error("SMART launch failed:", error);
    });
  }, []);

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-primary-50 to-primary-100">
      <div className="text-center">
        {/* Animated loading spinner */}
        <div className="mx-auto mb-6 h-16 w-16 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />

        <h1 className="text-2xl font-semibold text-primary-800">
          OpenFMR Operations
        </h1>
        <p className="mt-2 text-sm text-primary-600">
          Connecting to your health information system…
        </p>
      </div>
    </div>
  );
}

export default Launch;
