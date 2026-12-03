package screenshare

import "testing"

func TestIsOwner(t *testing.T) {
	rm := &RoomManager{rooms: map[string]*Room{}}
	room := rm.CreateRoom("alice", "tablet")

	if !rm.IsOwner(room.RoomID, "alice") {
		t.Error("owner refused")
	}
	if rm.IsOwner(room.RoomID, "mallory") {
		t.Error("another user accepted")
	}
	if rm.IsOwner("no-such-room", "alice") {
		t.Error("unknown room accepted")
	}
	if rm.IsOwner(room.RoomID, "") {
		t.Error("empty user accepted")
	}
}
