import React, { useState, useRef, useEffect } from "react";
import { Form, InputGroup, Button } from "react-bootstrap";
import { FaEye, FaEyeSlash } from "react-icons/fa";

function PasswordField(props) {
  const [inputType, setInputType] = useState("password");
  const [inputCursorPosition, setInputCursorPosition] = useState(0);
  const inputEl = useRef(null);

  function showHide(e) {
    e.preventDefault();
    e.stopPropagation();
    setInputType(inputType === "text" ? "password" : "text");
    inputEl.current.focus();
  }

  useEffect(() => {
    const init = () => {
      inputEl.current.selectionStart = inputCursorPosition;
    };
    init();
  }, [inputType, inputCursorPosition]);

  function saveCursorPosition(e) {
    setInputCursorPosition(e.target.selectionStart);
  }

  return (
    <InputGroup className="mb-3">
      <Form.Control
        type={inputType}
        {...props}
        ref={inputEl}
        onBlur={saveCursorPosition}
        autoComplete="new-password"
      />
      <Button
        variant="outline-secondary"
        onClick={showHide}
        aria-label={inputType === "text" ? "Hide password" : "Show password"}
        title={inputType === "text" ? "Hide password" : "Show password"}
      >
        {inputType === "text" ? <FaEyeSlash aria-hidden="true" /> : <FaEye aria-hidden="true" />}
      </Button>
    </InputGroup>
  );
}

export default PasswordField;
