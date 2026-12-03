package ui

import (
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/ddvk/rmfakecloud/internal/config"
)

func getUsersWith(t *testing.T, app *ReactAppWrapper, router http.Handler, token string) int {
	t.Helper()
	rec := httptest.NewRecorder()
	req := httptest.NewRequest(http.MethodGet, "/ui/api/users", nil)
	req.Header.Set("Authorization", "Bearer "+token)
	router.ServeHTTP(rec, req)
	return rec.Code
}

// A web session lasts a day. Demoting an admin has to take effect on the next
// request, not when that session runs out.
func TestDemotedAdminLosesAdminRoutesImmediately(t *testing.T) {
	root := mustUser(t, "root", "pw")
	root.IsAdmin = true
	storer := newFakeStorer(root)
	app, router := appWithStorer(t, &config.Config{}, storer)
	_, _, token := issueFor(t, app, root)

	if code := getUsersWith(t, app, router, token); code != http.StatusOK {
		t.Fatalf("admin before demotion: got %d, want 200", code)
	}

	storer.users["root"].IsAdmin = false

	if code := getUsersWith(t, app, router, token); code != http.StatusForbidden {
		t.Fatalf("admin after demotion: got %d, want 403", code)
	}
}
