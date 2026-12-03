import { ConvexAuthProvider } from "@convex-dev/auth/react";
import { ConvexReactClient } from "convex/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { api } from "../convex/_generated/api";
import App from "./App.tsx";
import { FaltaConvex } from "./views/FaltaConvex.tsx";
import "./index.css";

const url = import.meta.env.VITE_CONVEX_URL;

const raiz = document.getElementById("root");
if (!raiz) throw new Error("No está el contenedor de la aplicación.");

if (!url) {
  createRoot(raiz).render(
    <StrictMode>
      <FaltaConvex />
    </StrictMode>,
  );
} else {
  const convex = new ConvexReactClient(url);
  createRoot(raiz).render(
    <StrictMode>
      <ConvexAuthProvider
        client={convex}
        ambientSignIns={[]}
        api={{
          refreshSession: api.auth.refreshSession,
          signOut: api.auth.signOut,
          isAuthenticated: api.auth.isAuthenticated,
        }}
      >
        <App />
      </ConvexAuthProvider>
    </StrictMode>,
  );
}
