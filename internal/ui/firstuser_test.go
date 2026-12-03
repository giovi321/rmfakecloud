package ui

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/ddvk/rmfakecloud/internal/config"
)

func postLogin(t *testing.T, cfg *config.Config, storer *fakeUserStorer, body string) int {
	t.Helper()
	_, router := appWithStorer(t, cfg, storer)
	rec := httptest.NewRecorder()
	req := httptest.NewRequest(http.MethodPost, "/ui/api/login", strings.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	router.ServeHTTP(rec, req)
	return rec.Code
}

// Before the first account exists, whoever reaches the login page first used
// to become admin with the credentials they chose.
func TestFirstLoginWithoutTheSetupTokenCreatesNoUser(t *testing.T) {
	cfg := &config.Config{CreateFirstUser: true, SetupToken: "s3tup-t0ken"}
	storer := newFakeStorer()

	code := postLogin(t, cfg, storer, `{"email":"mallory","password":"anything"}`)

	if code == http.StatusOK {
		t.Fatal("first login without the setup token succeeded")
	}
	if len(storer.users) != 0 {
		t.Fatalf("a user was created: %v", storer.users)
	}
	if !cfg.CreateFirstUser {
		t.Fatal("a failed attempt ended first-user setup")
	}
}

func TestFirstLoginWithTheSetupTokenCreatesTheAdmin(t *testing.T) {
	cfg := &config.Config{CreateFirstUser: true, SetupToken: "s3tup-t0ken"}
	storer := newFakeStorer()

	code := postLogin(t, cfg, storer, `{"email":"owner","password":"s3tup-t0ken"}`)

	if code != http.StatusOK {
		t.Fatalf("got %d, want 200", code)
	}
	u, ok := storer.users["owner"]
	if !ok || !u.IsAdmin {
		t.Fatalf("admin not created: %+v", storer.users)
	}
	if cfg.CreateFirstUser || cfg.SetupToken != "" {
		t.Fatal("setup still open after the admin was created")
	}
}

func TestFirstLoginWithoutAConfiguredTokenIsRefused(t *testing.T) {
	cfg := &config.Config{CreateFirstUser: true}
	storer := newFakeStorer()

	if code := postLogin(t, cfg, storer, `{"email":"owner","password":""}`); code == http.StatusOK {
		t.Fatal("first login succeeded with no setup token configured")
	}
	if len(storer.users) != 0 {
		t.Fatalf("a user was created: %v", storer.users)
	}
}
