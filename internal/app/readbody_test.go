package app

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/gin-gonic/gin"
)

func TestReadBodyLimit(t *testing.T) {
	cases := []struct {
		name    string
		size    int
		limit   int64
		wantErr bool
	}{
		{"under the limit", 10, 16, false},
		{"at the limit", 16, 16, false},
		{"over the limit", 17, 16, true},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			w := httptest.NewRecorder()
			c, _ := gin.CreateTestContext(w)
			c.Request = httptest.NewRequest(http.MethodPost, "/", strings.NewReader(strings.Repeat("x", tc.size)))
			body, err := readBody(c, tc.limit)
			if tc.wantErr {
				if err == nil {
					t.Fatalf("want error, read %d bytes", len(body))
				}
				return
			}
			if err != nil {
				t.Fatal(err)
			}
			if len(body) != tc.size {
				t.Errorf("read %d bytes, want %d", len(body), tc.size)
			}
		})
	}
}
