import React from "react";
import { Link } from "react-router-dom";

const NoMatch = () => {
  return (
    <div className="empty-state">
      <h1>Page not found</h1>
      <p>This address does not match any page on this server.</p>
      <Link to="/documents" className="btn btn-outline-secondary">Go to documents</Link>
    </div>
  );
};

export default NoMatch;
