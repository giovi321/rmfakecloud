package ui

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/ddvk/rmfakecloud/internal/screenshare"
	"github.com/gin-gonic/gin"
)

func TestWebScreenshareRoomsRefuseOtherUsers(t *testing.T) {
	rm := screenshare.NewRoomManager()
	room := rm.CreateRoom("alice", "alice-tablet")
	app := &ReactAppWrapper{roomManager: rm}

	r := gin.New()
	r.Use(func(c *gin.Context) {
		c.Set(userIDContextKey, "mallory")
		c.Set(browserIDContextKey, "mallory-browser")
		c.Next()
	})
	r.GET("/room/:roomId", app.screenshareGetRoom)
	r.POST("/room/:roomId/answer", app.screenshareSendAnswer)

	for _, req := range []*http.Request{
		httptest.NewRequest(http.MethodGet, "/room/"+room.RoomID, nil),
		httptest.NewRequest(http.MethodPost, "/room/"+room.RoomID+"/answer",
			strings.NewReader(`{"payload":{},"targetClientId":"alice-tablet"}`)),
	} {
		req.Header.Set("Content-Type", "application/json")
		rec := httptest.NewRecorder()
		r.ServeHTTP(rec, req)
		if rec.Code != http.StatusNotFound {
			t.Errorf("%s %s by another user: got %d, want 404", req.Method, req.URL.Path, rec.Code)
		}
	}
	if msgs := rm.GetMessages(room.RoomID, 0); len(msgs) != 0 {
		t.Fatalf("another user injected messages: %v", msgs)
	}
}
