package app

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/ddvk/rmfakecloud/internal/app/hub"
	"github.com/ddvk/rmfakecloud/internal/config"
	"github.com/ddvk/rmfakecloud/internal/screenshare"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

func screenshareRouter(rm *screenshare.RoomManager, uid string) *gin.Engine {
	app := &App{cfg: &config.Config{}, roomManager: rm, hub: hub.NewHub()}
	r := gin.New()
	r.Use(func(c *gin.Context) {
		c.Set(userIDKey, uid)
		c.Set(deviceIDKey, uid+"-device")
		c.Next()
	})
	r.GET("/rooms/:roomId", app.screenshareGetRoom)
	r.DELETE("/rooms/:roomId", app.screenshareDeleteRoom)
	r.POST("/rooms/:roomId/keepalive", app.screenshareKeepalive)
	r.POST("/rooms/:roomId/messages/broadcast", app.screenshareBroadcast)
	r.POST("/rooms/:roomId/messages/direct", app.screenshareDirect)
	return r
}

// A room ID is enough to read, signal into, keep alive or delete a room unless
// each handler checks that the caller owns it.
func TestScreenshareRoomsRefuseOtherUsers(t *testing.T) {
	rm := screenshare.NewRoomManager()
	room := rm.CreateRoom("alice", "alice-tablet")
	mallory := screenshareRouter(rm, "mallory")

	requests := []struct{ method, path, body string }{
		{http.MethodGet, "/rooms/" + room.RoomID, ""},
		{http.MethodPost, "/rooms/" + room.RoomID + "/keepalive", ""},
		{http.MethodPost, "/rooms/" + room.RoomID + "/messages/broadcast", `{"payload":{"type":"offer"}}`},
		{http.MethodPost, "/rooms/" + room.RoomID + "/messages/direct", `{"payload":{},"targetClientId":"alice-tablet"}`},
		{http.MethodDelete, "/rooms/" + room.RoomID, ""},
	}
	for _, r := range requests {
		rec := httptest.NewRecorder()
		req := httptest.NewRequest(r.method, r.path, strings.NewReader(r.body))
		req.Header.Set("Content-Type", "application/json")
		mallory.ServeHTTP(rec, req)
		if rec.Code != http.StatusNotFound {
			t.Errorf("%s %s by another user: got %d, want 404", r.method, r.path, rec.Code)
		}
	}
	if !rm.RoomExists(room.RoomID) {
		t.Fatal("another user deleted the room")
	}
	if msgs := rm.GetMessages(room.RoomID, 0); len(msgs) != 0 {
		t.Fatalf("another user injected messages: %v", msgs)
	}
}

func TestScreenshareOwnerCanUseTheRoom(t *testing.T) {
	rm := screenshare.NewRoomManager()
	room := rm.CreateRoom("alice", "alice-tablet")
	alice := screenshareRouter(rm, "alice")

	rec := httptest.NewRecorder()
	alice.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/rooms/"+room.RoomID, nil))
	if rec.Code != http.StatusOK {
		t.Fatalf("owner get room: got %d, want 200", rec.Code)
	}

	rec = httptest.NewRecorder()
	alice.ServeHTTP(rec, httptest.NewRequest(http.MethodDelete, "/rooms/"+room.RoomID, nil))
	if rec.Code != http.StatusNoContent {
		t.Fatalf("owner delete: got %d, want 204", rec.Code)
	}
	if rm.RoomExists(room.RoomID) {
		t.Fatal("owner could not delete the room")
	}
}

// Rooms live in memory, so a restart drops them while the tablet keeps sending keepalives.
// A keepalive for an unknown room re-creates it for the caller; a live room of another user stays refused.
func TestScreenshareKeepaliveRestoresLostRoom(t *testing.T) {
	rm := screenshare.NewRoomManager()
	alice := screenshareRouter(rm, "alice")
	roomID := uuid.NewString()

	rec := httptest.NewRecorder()
	alice.ServeHTTP(rec, httptest.NewRequest(http.MethodPost, "/rooms/"+roomID+"/keepalive", nil))
	if rec.Code != http.StatusOK {
		t.Fatalf("keepalive for a lost room: got %d, want 200", rec.Code)
	}
	if !rm.IsOwner(roomID, "alice") {
		t.Fatal("lost room was not restored for its caller")
	}

	rec = httptest.NewRecorder()
	screenshareRouter(rm, "mallory").ServeHTTP(rec, httptest.NewRequest(http.MethodPost, "/rooms/"+roomID+"/keepalive", nil))
	if rec.Code != http.StatusNotFound {
		t.Fatalf("keepalive by another user on a restored room: got %d, want 404", rec.Code)
	}
	if !rm.IsOwner(roomID, "alice") {
		t.Fatal("another user took over the restored room")
	}

	rec = httptest.NewRecorder()
	alice.ServeHTTP(rec, httptest.NewRequest(http.MethodPost, "/rooms/not-a-uuid/keepalive", nil))
	if rec.Code != http.StatusNotFound || rm.RoomExists("not-a-uuid") {
		t.Fatalf("keepalive with a non-UUID room id: got %d, restored=%v; want 404, not restored", rec.Code, rm.RoomExists("not-a-uuid"))
	}
}
