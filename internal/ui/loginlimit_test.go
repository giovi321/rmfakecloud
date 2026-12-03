package ui

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/ddvk/rmfakecloud/internal/config"
)

type fakeClock struct{ t time.Time }

func (f *fakeClock) now() time.Time { return f.t }

func TestLoginLimiterBlocksAfterRepeatedFailures(t *testing.T) {
	clock := &fakeClock{t: time.Unix(1_000_000, 0)}
	l := newLoginLimiter(3, 10*time.Minute)
	l.now = clock.now

	for i := 0; i < 3; i++ {
		if l.blocked("1.2.3.4") {
			t.Fatalf("blocked after %d failures", i)
		}
		l.fail("1.2.3.4")
	}
	if !l.blocked("1.2.3.4") {
		t.Fatal("not blocked after reaching the limit")
	}
	if l.blocked("5.6.7.8") {
		t.Fatal("another address is blocked")
	}

	clock.t = clock.t.Add(10*time.Minute + time.Second)
	if l.blocked("1.2.3.4") {
		t.Fatal("still blocked after the window")
	}
}

func TestLoginLimiterSuccessClearsFailures(t *testing.T) {
	l := newLoginLimiter(3, 10*time.Minute)
	l.fail("1.2.3.4")
	l.fail("1.2.3.4")
	l.succeed("1.2.3.4")
	l.fail("1.2.3.4")
	l.fail("1.2.3.4")
	if l.blocked("1.2.3.4") {
		t.Fatal("failures before a success still count")
	}
}

func TestNilLoginLimiterNeverBlocks(t *testing.T) {
	var l *loginLimiter
	l.fail("1.2.3.4")
	l.succeed("1.2.3.4")
	if l.blocked("1.2.3.4") {
		t.Fatal("a nil limiter blocked")
	}
}

// Password guessing against /ui/api/login has to slow down even on an
// instance without fail2ban in front of it.
func TestPasswordLoginIsThrottledPerAddress(t *testing.T) {
	user := mustUser(t, "alice", "hunter2")
	app, router := appWithStorer(t, &config.Config{}, newFakeStorer(user))
	app.loginLimiter = newLoginLimiter(3, 10*time.Minute)

	login := func(password string) int {
		rec := httptest.NewRecorder()
		req := httptest.NewRequest(http.MethodPost, "/ui/api/login",
			strings.NewReader(`{"email":"alice","password":"`+password+`"}`))
		req.Header.Set("Content-Type", "application/json")
		router.ServeHTTP(rec, req)
		return rec.Code
	}

	for i := 0; i < 3; i++ {
		if code := login("wrong"); code != http.StatusUnauthorized {
			t.Fatalf("attempt %d: got %d, want 401", i+1, code)
		}
	}
	if code := login("hunter2"); code != http.StatusTooManyRequests {
		t.Fatalf("right password while blocked: got %d, want 429", code)
	}
}

func TestProxyHintOnlyWhenForwardedWithoutTrust(t *testing.T) {
	cases := []struct {
		name      string
		trust     bool
		forwarded bool
		want      bool
	}{
		{"direct client", false, false, false},
		{"proxy, not trusted", false, true, true},
		{"proxy, trusted", true, true, false},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			r := httptest.NewRequest(http.MethodPost, "/ui/api/login", nil)
			if tc.forwarded {
				r.Header.Set("X-Forwarded-For", "203.0.113.7")
			}
			if got := untrustedProxyHeaders(r, tc.trust); got != tc.want {
				t.Errorf("got %v, want %v", got, tc.want)
			}
		})
	}
}
