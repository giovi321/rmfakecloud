import { useState } from "react";
import Form from "react-bootstrap/Form";
import Button from "react-bootstrap/Button";

import apiservice from "../../services/api.service";
import { useAuthState } from "../../common/useAuthContext";
import PasswordField from "./PasswordField";
import { logout } from "../../common/actions";

export default function OwnUserProfile() {
  const { state:{ user }, dispatch } = useAuthState();
  const userId = user.UserID

  const [formErrors, setFormErrors] = useState({});
  const [resetPasswordForm, setResetPasswordForm] = useState({
    userid: userId,
    currentPassword: "",
    newPassword: "",
    confirmNewPassword: "",
  });

  function handleChange({ target }) {
    setResetPasswordForm({ ...resetPasswordForm, [target.name]: target.value });
  }

  function formIsValid() {
    const _errors = {};

    // if (!resetPasswordForm.email) _errors.email = "email is required";
    if (!resetPasswordForm.currentPassword)
      _errors.currentPassword = "Enter your current password";
    if (!resetPasswordForm.newPassword)
      _errors.newPassword = "Enter a new password";
    if (!resetPasswordForm.confirmNewPassword)
      _errors.confirmNewPassword = "Repeat the new password";
    if (resetPasswordForm.confirmNewPassword !== resetPasswordForm.newPassword)
      _errors.confirmNewPassword = "The two new passwords do not match";

    setFormErrors(_errors);

    return Object.keys(_errors).length === 0;
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (!formIsValid()) return;

    apiservice.resetPassword(resetPasswordForm)
      .then(r => {
        if (r.ok) {
          logout(dispatch)

          return
        }
        if (r.status === 400) {
          return r.json()
        }
        throw new Error("unknown error: " + r.status)
      })
      .then(j => {
        if (j && j.error){
          setFormErrors(j)
          return
        } else {
          setFormErrors({error:"invalid data"})
        }
      })
      .catch(e => {
        console.log(e)
        setFormErrors({
          error:e.toString()
        })
      })
  }

  return (
    <>
      <h2 className="fs-5 fw-semibold mt-4 mb-3">Change password</h2>
      <Form onSubmit={handleSubmit} autoComplete="off">
        <Form.Group controlId="formPassword">
          <Form.Label>Current password</Form.Label>
          <Form.Control
            className="mb-3"
            name="currentPassword"
            type="password"
            value={resetPasswordForm.currentPassword}
            onChange={handleChange}
            autoComplete="off"
          />
          {formErrors.currentPassword && (
            <div className="invalid-feedback d-block mt-n2 mb-3">{formErrors.currentPassword}</div>
          )}
        </Form.Group>
        <Form.Group controlId="formNewPassword">
          <Form.Label>New password</Form.Label>
          <PasswordField
            name="newPassword"
            value={resetPasswordForm.newPassword}
            onChange={handleChange}
          />
          {formErrors.newPassword && (
            <div className="invalid-feedback d-block mt-n2 mb-3">{formErrors.newPassword}</div>
          )}
        </Form.Group>
        <Form.Group controlId="formConfirmNewPassword">
          <Form.Label>Confirm new password</Form.Label>
          <PasswordField
            name="confirmNewPassword"
            value={resetPasswordForm.confirmNewPassword}
            onChange={handleChange}
          />
          {formErrors.confirmNewPassword && (
            <div className="invalid-feedback d-block mt-n2 mb-3">{formErrors.confirmNewPassword}</div>
          )}
        </Form.Group>
        {formErrors.error && (
          <div className="alert alert-danger">
            {formErrors.error}
          </div>
        )}

        <Button variant="primary" type="submit">
          Change password
        </Button>
      </Form>
    </>
  );
}
