package app

import (
	"net/http/httptest"
	"testing"

	"github.com/ddvk/rmfakecloud/internal/config"
)

func TestWebsocketOriginCheck(t *testing.T) {
	app := &App{cfg: &config.Config{StorageURL: "https://cloud.example.com"}}
	check := app.websocketOriginAllowed

	cases := []struct {
		name, host, origin string
		want               bool
	}{
		{"native client, no origin", "10.0.0.5:3000", "", true},
		{"same host", "cloud.example.com", "https://cloud.example.com", true},
		{"same host, different case", "cloud.example.com", "https://Cloud.Example.com", true},
		{"public name behind a proxy", "10.0.0.5:3000", "https://cloud.example.com", true},
		{"another site", "cloud.example.com", "https://evil.example.net", false},
		{"lookalike host", "cloud.example.com", "https://cloud.example.com.evil.net", false},
		{"unparseable origin", "cloud.example.com", "://", false},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			r := httptest.NewRequest("GET", "/ws", nil)
			r.Host = tc.host
			if tc.origin != "" {
				r.Header.Set("Origin", tc.origin)
			}
			if got := check(r); got != tc.want {
				t.Errorf("got %v, want %v", got, tc.want)
			}
		})
	}
}
