import React from "react";
import ReactDOM from "react-dom/client";
import App from "./Root";
import "./index.css";
import "./design-system/pills.css";
import "./design-system/refine.css";
import "./design-system/type.css";
import "./design-system/modern.css";
import "./design-system/palette.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
