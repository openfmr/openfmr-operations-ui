/**
 * fhirWrapper.ts — SMART on FHIR Utility Functions (Standalone Launch)
 *
 * This module wraps the `fhirclient` library for the SMART on FHIR
 * **standalone launch** flow. The FHIR base URL should point to a FHIR
 * server (or proxy) whose .well-known/smart-configuration advertises
 * the Keycloak OAuth2 endpoints.
 *
 * Environment variables (injected by Vite at build time):
 *   VITE_FHIR_BASE_URL  — The FHIR server endpoint (absolute URL)
 *   VITE_CLIENT_ID       — The OAuth2 client ID registered in Keycloak
 *   VITE_SCOPES          — Space-separated OAuth2 scopes
 *   VITE_REDIRECT_URI    — Where to return after authorization
 */

import FHIR from "fhirclient";
import Client from "fhirclient/lib/Client";

/**
 * Initiate the SMART on FHIR OAuth2 authorization flow (standalone launch).
 *
 * The operations UI requests broader scopes for administrative workflows.
 *
 * Call this from the /launch route.
 */
export function initSmartLaunch(): Promise<string | void> {
  // Build an absolute URL for the FHIR server — the fhirclient library
  // requires serverUrl to begin with "http(s)".
  const fhirBase =
    import.meta.env.VITE_FHIR_BASE_URL ||
    `${window.location.origin}/fhir`;

  return FHIR.oauth2.authorize({
    clientId: import.meta.env.VITE_CLIENT_ID || "openfmr-smart-client",
    scope: import.meta.env.VITE_SCOPES || "openid profile email fhirUser",
    redirectUri:
      import.meta.env.VITE_REDIRECT_URI || window.location.origin + "/",
    iss: fhirBase,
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

/**
 * Log out the current user.
 *
 * Clears the fhirclient session from sessionStorage and redirects the
 * browser to Keycloak's end_session_endpoint. After Keycloak logs the
 * user out, it redirects back to the app's /launch page.
 */
export function logout(): void {
  // Extract the id_token from the SMART state before clearing sessionStorage
  let idToken = "";
  try {
    const smartKey = sessionStorage.getItem("SMART_KEY");
    if (smartKey) {
      const stateId = JSON.parse(smartKey);
      const stateStr = sessionStorage.getItem(stateId);
      if (stateStr) {
        const state = JSON.parse(stateStr);
        if (state.tokenResponse && state.tokenResponse.id_token) {
          idToken = state.tokenResponse.id_token;
        }
      }
    }
  } catch (e) {
    console.warn("Could not extract id_token for logout:", e);
  }

  sessionStorage.clear();

  const keycloakLogout = "http://localhost:8180/realms/openfmr/protocol/openid-connect/logout";
  const redirectAfterLogout = `${window.location.origin}/launch`;
  
  let logoutUrl = `${keycloakLogout}?post_logout_redirect_uri=${encodeURIComponent(redirectAfterLogout)}&client_id=openfmr-smart-client`;
  
  // Keycloak >= 18 requires id_token_hint for an automated redirect
  if (idToken) {
    logoutUrl += `&id_token_hint=${idToken}`;
  }
  
  window.location.href = logoutUrl;
}
