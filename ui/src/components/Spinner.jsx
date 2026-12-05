import React from "react";
import { Spinner as BSpinner } from "react-bootstrap";

export default function Spinner({ label = "Loading…" }) {
  return (
    <div className="loading-inline" role="status">
      <BSpinner animation="border" size="sm" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}
