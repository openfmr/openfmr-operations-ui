import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import "./index.css";

/**
 * Application Entry Point
 *
 * Wraps the entire app in <BrowserRouter> so that React Router can
 * manage client-side navigation. The Nginx config (and Vite dev server)
 * are set up to route all requests to index.html, which makes this work.
 */
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
