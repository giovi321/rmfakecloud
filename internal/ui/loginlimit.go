package ui

import (
	"net/http"
	"sync"
	"time"
)

// Defaults match fail2ban's maxretry, findtime and bantime, the tool the docs
// recommend in front of a public instance.
const (
	loginMaxFailures = 5
	loginWindow      = 10 * time.Minute
	// loginTrackedMax bounds the map: past it, addresses with no recent
	// failure are dropped.
	loginTrackedMax = 10000
)

// loginLimiter counts failed web logins per client address. An address with
// max failures inside window is refused until the oldest of them ages out.
// A nil limiter never blocks.
type loginLimiter struct {
	mu       sync.Mutex
	failures map[string][]time.Time
	max      int
	window   time.Duration
	now      func() time.Time
}

func newLoginLimiter(max int, window time.Duration) *loginLimiter {
	return &loginLimiter{
		failures: map[string][]time.Time{},
		max:      max,
		window:   window,
		now:      time.Now,
	}
}

// recent drops failures older than the window and returns what is left.
// The caller holds mu.
func (l *loginLimiter) recent(addr string, now time.Time) []time.Time {
	kept := l.failures[addr][:0]
	for _, t := range l.failures[addr] {
		if now.Sub(t) < l.window {
			kept = append(kept, t)
		}
	}
	if len(kept) == 0 {
		delete(l.failures, addr)
		return nil
	}
	l.failures[addr] = kept
	return kept
}

func (l *loginLimiter) blocked(addr string) bool {
	if l == nil {
		return false
	}
	l.mu.Lock()
	defer l.mu.Unlock()
	return len(l.recent(addr, l.now())) >= l.max
}

func (l *loginLimiter) fail(addr string) {
	if l == nil {
		return
	}
	l.mu.Lock()
	defer l.mu.Unlock()
	now := l.now()
	if len(l.failures) >= loginTrackedMax {
		for a := range l.failures {
			l.recent(a, now)
		}
	}
	l.failures[addr] = append(l.recent(addr, now), now)
}

func (l *loginLimiter) succeed(addr string) {
	if l == nil {
		return
	}
	l.mu.Lock()
	defer l.mu.Unlock()
	delete(l.failures, addr)
}

// untrustedProxyHeaders reports a request that came through a reverse proxy
// while RM_TRUST_PROXY is off. The limiter then sees the proxy's address for
// every client, so failures from one visitor block password login for all.
func untrustedProxyHeaders(r *http.Request, trustProxy bool) bool {
	if trustProxy {
		return false
	}
	return r.Header.Get("X-Forwarded-For") != "" || r.Header.Get("X-Real-IP") != ""
}
