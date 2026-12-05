import React, {useState, useLayoutEffect} from "react";
import apiservice from "../../services/api.service"
import Button from 'react-bootstrap/Button';
import Alert from 'react-bootstrap/Alert';
import { FaRepeat } from "react-icons/fa6";

import styles from "./Connect.module.scss";

export default function CodeGenerator() {

  const [code, setCode] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  const newCode = async () => {
    setCode("")
    setError("")
    setLoading(true)
    const code = await apiservice.getCode()
      .catch(e => {
        setError(e)
      })
      .finally(() => setLoading(false))
    setCode(code || "")
  }

  useLayoutEffect(() => {
    newCode()
  }, [])

  return (
    <div className="page">
      <div className={styles.connect}>
        <h1>Connect a device</h1>
        <p className="page-lede">
          Enter this one-time code on the tablet or in a reMarkable app when it
          asks for one, to pair it with this server.
        </p>

        {error ? (
          <Alert variant="danger">
            A code could not be created: {error.message || String(error)}
          </Alert>
        ) : (
          <output className={styles.code} aria-live="polite" aria-busy={loading}>
            {code || <span className={styles.placeholder}>{loading ? "Creating code…" : ""}</span>}
          </output>
        )}

        <Button variant="outline-secondary" onClick={newCode} disabled={loading}>
          <FaRepeat aria-hidden="true" /> New code
        </Button>
      </div>
    </div>
  );
}
