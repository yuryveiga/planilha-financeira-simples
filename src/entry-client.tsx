import { hydrateRoot } from "react-dom/client";
import { StartClient } from "@tanstack/react-start/client";
import { getRouter } from "./router";

// Initialize the router
getRouter();

hydrateRoot(document, <StartClient />);
