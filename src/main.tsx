import React from "react";
import ReactDOM from "react-dom/client";
import OverlayApp from "./routes/OverlayApp";
import ConfigApp from "./routes/ConfigApp";
import "./styles/globals.css";

const params = new URLSearchParams(window.location.search);
const windowKind = params.get("window") ?? "overlay";

document.body.setAttribute("data-window", windowKind);

const App = windowKind === "config" ? ConfigApp : OverlayApp;

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
