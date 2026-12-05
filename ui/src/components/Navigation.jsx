import React from "react";
import { Nav, Navbar, NavDropdown, Container } from "react-bootstrap";
import { logout } from "../common/actions";
import { useAuthState } from "../common/useAuthContext";
import { NavLink, useHistory } from "react-router-dom";

const NavigationBar = () => {
  const { state:{user}, dispatch } = useAuthState();
  const history = useHistory();

  async function handleLogout(e) {
    await logout(dispatch);
    // Landing on the logout page instead of the current one matters when the
    // provider is the only way in: any other page redirects straight back to
    // it and signs the user in again.
    history.push("/logged-out");
  }

  function isAdmin() {
    return user && user.Roles && user.Roles[0] === "Admin";
  }
  return (
    <Navbar className="sticky-top" expand="md" collapseOnSelect>
      <Container fluid>
        <Navbar.Brand as="div">
          <Nav.Link as={NavLink} to="/" exact>
            rmfakecloud
          </Nav.Link>
        </Navbar.Brand>
        {user && (
          <>
            <Navbar.Toggle aria-controls="main-nav" />
            <Navbar.Collapse id="main-nav">
              <Nav>
                <Nav.Link as={NavLink} to="/documents" eventKey="documents">
                  Documents
                </Nav.Link>
                <Nav.Link as={NavLink} to="/integrations" eventKey="integrations">
                  Integrations
                </Nav.Link>
                <Nav.Link as={NavLink} to="/connect" eventKey="connect">
                  Connect
                </Nav.Link>
                <Nav.Link as={NavLink} to="/screenshare" eventKey="screenshare">
                  Screen share
                </Nav.Link>
                {isAdmin() && (
                  <Nav.Link as={NavLink} to="/admin" eventKey="admin">
                    Admin
                  </Nav.Link>
                )}
              </Nav>
              <Nav className="ms-md-auto">
                <NavDropdown id="userMenu" title={user.UserID} align="end">
                  <NavDropdown.Item as={NavLink} to="/profile" eventKey="profile">Profile</NavDropdown.Item>
                  <NavDropdown.Divider />
                  <NavDropdown.Item as="button" onClick={handleLogout}>Log out</NavDropdown.Item>
                </NavDropdown>
              </Nav>
            </Navbar.Collapse>
          </>
        )}
      </Container>
    </Navbar>
  );
};

export default NavigationBar;
