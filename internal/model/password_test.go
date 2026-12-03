package model

import "testing"

func TestCheckPasswordAcceptsItsOwnHash(t *testing.T) {
	u := &User{}
	if err := u.SetPassword("hunter2"); err != nil {
		t.Fatal(err)
	}
	if ok, err := u.CheckPassword("hunter2"); err != nil || !ok {
		t.Fatalf("right password: ok=%v err=%v", ok, err)
	}
	if ok, err := u.CheckPassword("wrong"); err != nil || ok {
		t.Fatalf("wrong password: ok=%v err=%v", ok, err)
	}
}

// A .userprofile can be edited by hand, so the stored hash is input: a
// malformed one must fail cleanly, never panic and never match.
func TestCheckPasswordRejectsMalformedHashes(t *testing.T) {
	const salt = "c2FsdHNhbHRzYWx0c2FsdA"
	const hash = "aGFzaGhhc2hoYXNoaGFzaGhhc2hoYXNoaGFzaGhhc2g"
	for _, stored := range []string{
		"",
		"plaintext",
		"$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy", // bcrypt, 4 fields
		"$argon2id$v=19$m=3072,t=5,p=4$" + salt,                        // 5 fields
		"$argon2id$v=19$m=3072,t=5,p=4$" + salt + "$" + hash + "$x",    // 7 fields
		"$argon2i$v=19$m=3072,t=5,p=4$" + salt + "$" + hash,            // other variant
		"$argon2id$v=19$m=3072,t=5,p=4$" + salt + "$",                  // empty hash
		"$argon2id$v=19$m=3072,t=0,p=4$" + salt + "$" + hash,           // zero rounds
		"$argon2id$v=19$m=3072,t=5,p=0$" + salt + "$" + hash,           // zero threads
	} {
		t.Run(stored, func(t *testing.T) {
			defer func() {
				if r := recover(); r != nil {
					t.Fatalf("panicked: %v", r)
				}
			}()
			u := &User{Password: stored}
			ok, err := u.CheckPassword("anything")
			if ok {
				t.Fatal("a malformed hash matched")
			}
			if err == nil {
				t.Fatal("want an error for a malformed hash")
			}
		})
	}
}
