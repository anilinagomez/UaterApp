import React from "react";
import ReactDOM from "react-dom/client";
import App from "./Root";
import "./index.css";
import "./design-system/pills.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
