package mqtt

import (
	"testing"

	"github.com/ddvk/rmfakecloud/internal/screenshare"
)

// A room ID names another user's room just as well as one's own, so every
// signaling handler that accepts an explicit room ID has to check ownership.
func TestSignalingRefusesAnotherUsersRoom(t *testing.T) {
	rm := screenshare.NewRoomManager()
	room := rm.CreateRoom("alice", "alice-tablet")
	h := &AuthHook{roomManager: rm}

	h.handleJoinRoom("mallory-client", "mallory", &SignalingMessage{RoomId: room.RoomID}, 0)
	for _, c := range rm.GetClients(room.RoomID) {
		if c.UserID == "mallory" {
			t.Fatal("another user joined the room")
		}
	}

	h.handleBroadcast("mallory-client", "mallory", &SignalingMessage{RoomId: room.RoomID, Payload: map[string]interface{}{"type": "offer"}}, 0)
	h.handleDirect("mallory-client", "mallory", &SignalingMessage{RoomId: room.RoomID, ClientId: "alice-tablet", Payload: map[string]interface{}{}}, 0)
	if msgs := rm.GetMessages(room.RoomID, 0); len(msgs) != 0 {
		t.Fatalf("another user injected messages: %v", msgs)
	}
}

func TestSignalingOwnerCanJoinAndBroadcast(t *testing.T) {
	rm := screenshare.NewRoomManager()
	room := rm.CreateRoom("alice", "alice-tablet")
	h := &AuthHook{roomManager: rm}

	h.handleJoinRoom("alice-desktop", "alice", &SignalingMessage{RoomId: room.RoomID}, 0)
	if len(rm.GetClients(room.RoomID)) != 2 {
		t.Fatalf("owner's second device did not join: %v", rm.GetClients(room.RoomID))
	}

	h.handleBroadcast("alice-tablet", "alice", &SignalingMessage{RoomId: room.RoomID, Payload: map[string]interface{}{"type": "offer"}}, 0)
	if len(rm.GetMessages(room.RoomID, 0)) != 1 {
		t.Fatal("owner's broadcast was not stored")
	}
}
