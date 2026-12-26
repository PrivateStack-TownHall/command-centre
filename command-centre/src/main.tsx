import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/index.css";
import App from "./app/App.tsx";
import { configureUpstreamBffUrl } from "./lib/upstream-client";

configureUpstreamBffUrl(import.meta.env.VITE_BFF_URL);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
