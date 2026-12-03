package app

import (
	"net/mail"
	"testing"

	"github.com/ddvk/rmfakecloud/internal/model"
)

func TestEmailSenderNeverUsesRequestFrom(t *testing.T) {
	account := &mail.Address{Address: "owner@example.com"}
	override := &mail.Address{Name: "rmfakecloud", Address: "noreply@example.net"}

	cases := []struct {
		name        string
		account     *mail.Address
		override    *mail.Address
		wantFrom    string
		wantReplyTo string
		wantErr     bool
	}{
		{"account address, no override", account, nil, "owner@example.com", "", false},
		{"account address, override", account, override, "noreply@example.net", "owner@example.com", false},
		{"no account address, override", nil, override, "noreply@example.net", "", false},
		{"no account address, no override", nil, nil, "", "", true},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			from, replyTo, err := emailSender(tc.account, tc.override)
			if tc.wantErr {
				if err == nil {
					t.Fatalf("want error, got from=%v", from)
				}
				return
			}
			if err != nil {
				t.Fatal(err)
			}
			if from.Address != tc.wantFrom {
				t.Errorf("from = %q, want %q", from.Address, tc.wantFrom)
			}
			got := ""
			if replyTo != nil {
				got = replyTo.Address
			}
			if got != tc.wantReplyTo {
				t.Errorf("replyTo = %q, want %q", got, tc.wantReplyTo)
			}
		})
	}
}

func TestAccountEmailFallsBackToUserID(t *testing.T) {
	cases := []struct {
		name string
		user *model.User
		want string
	}{
		{"email set", &model.User{ID: "alice@example.com", Email: "alice@work.example"}, "alice@work.example"},
		{"email empty, id is an address", &model.User{ID: "alice@example.com"}, "alice@example.com"},
		{"email invalid, id is an address", &model.User{ID: "alice@example.com", Email: "not an address"}, "alice@example.com"},
		{"no usable address", &model.User{ID: "alice", Email: ""}, ""},
		{"no user", nil, ""},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			got := ""
			if a := accountEmail(tc.user); a != nil {
				got = a.Address
			}
			if got != tc.want {
				t.Errorf("accountEmail = %q, want %q", got, tc.want)
			}
		})
	}
}
