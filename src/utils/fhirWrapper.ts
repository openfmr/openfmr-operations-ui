/**
 * fhirWrapper.ts — SMART on FHIR Utility Functions
 *
 * This module wraps the `fhirclient` library to provide a clean, typed API
 * for the two-step SMART launch flow:
 *
 *   Step 1 — authorize():
 *     The EHR or Identity Provider redirects the user to /launch.
 *     We call FHIR.oauth2.authorize() which constructs the OAuth2
 *     authorization URL and redirects the browser to the IdP's
 *     /authorize endpoint. The user authenticates there.
 *
 *   Step 2 — ready():
 *     After authentication, the IdP redirects back to our app (at /)
 *     with an authorization code in the URL. We call FHIR.oauth2.ready()
 *     which exchanges the code for an access token and returns an
 *     authenticated FHIR Client instance. This client has the token
 *     baked in, so every request it makes is automatically authorized.
 *
 * Environment variables (injected by Vite at build time):
 *   VITE_FHIR_BASE_URL  — The FHIR server endpoint
 *   VITE_CLIENT_ID       — The OAuth2 client ID
 *   VITE_SCOPES          — Space-separated OAuth2 scopes
 *   VITE_REDIRECT_URI    — Where to return after authorization
 */

import FHIR from "fhirclient";
import Client from "fhirclient/lib/Client";

/**
 * Initiate the SMART on FHIR OAuth2 authorization flow.
 *
 * This function does NOT return — it triggers a full-page redirect to the
 * Identity Provider's authorization endpoint (e.g., Keycloak).
 *
 * The operations UI requests SYSTEM-level scopes because it acts on behalf
 * of administrative staff, not in the context of a single patient launch:
 *
 *   - launch/patient     : Allows the app to request a patient context
 *   - openid             : OpenID Connect identity token
 *   - fhirUser           : Access to the logged-in user's FHIR resource
 *   - user/Patient.read  : Read any Patient resource
 *   - user/Patient.write : Create/update Patient resources (registration)
 *   - user/Encounter.write : Create Encounter resources (check-in)
 *   - user/Claim.read    : Read Claim resources (billing)
 *
 * Call this from the /launch route.
 */
export function initSmartLaunch(): Promise<string | void> {
  return FHIR.oauth2.authorize({
    clientId: import.meta.env.VITE_CLIENT_ID || "openfmr-operations-ui",
    scope:
      import.meta.env.VITE_SCOPES ||
      "launch/patient openid fhirUser user/Patient.read user/Patient.write user/Encounter.write user/Claim.read",
    redirectUri:
      import.meta.env.VITE_REDIRECT_URI || window.location.origin + "/",
    // The FHIR server's base URL. The fhirclient library uses this
    // to discover the OAuth2 endpoints via the server's
    // /.well-known/smart-configuration or CapabilityStatement.
    iss: import.meta.env.VITE_FHIR_BASE_URL || "http://localhost:8080/fhir",
  });
}

/**
 * Complete the SMART on FHIR OAuth2 handshake.
 *
 * After the IdP redirects back with an authorization code, this function
 * exchanges that code for an access token (and optional refresh token).
 * It returns a fully authenticated FHIR Client that includes the token
 * in every outgoing request header.
 *
 * Call this from the OperationsDashboard route (/).
 */
export function completeSmartHandshake(): Promise<Client> {
  return FHIR.oauth2.ready();
}
