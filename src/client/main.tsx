import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app";
import { TooltipProvider } from "./components/ui/tooltip";
import { ConfirmProvider } from "./components/ui/confirm-dialog";
import "./index.css";

// Agent mode (?agent or ?mode=agent) grows every target to the touch size.
const params = new URLSearchParams(window.location.search);
if (params.has("agent") || params.get("mode") === "agent") {
  document.documentElement.setAttribute("data-agent", "");
}

createRoot(document.getElementById("app")!).render(
  <StrictMode>
    <TooltipProvider>
      <ConfirmProvider>
        <App />
      </ConfirmProvider>
    </TooltipProvider>
  </StrictMode>
);
