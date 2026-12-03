package fs

import (
	"archive/zip"
	"bytes"
	"os"
	"path"
	"runtime"
	"testing"

	"github.com/ddvk/rmfakecloud/internal/config"
)

const testRmDocID = "8f6b2a5e-6a3c-4d6e-9a8b-3d2f1c0b9a87"

func buildRmDoc(t *testing.T, payload []byte) []byte {
	t.Helper()
	var buf bytes.Buffer
	zw := zip.NewWriter(&buf)
	w, err := zw.Create(testRmDocID + ".metadata")
	if err != nil {
		t.Fatal(err)
	}
	w.Write([]byte(`{"visibleName":"test","type":"DocumentType","parent":""}`))
	w, err = zw.Create(testRmDocID + ".content")
	if err != nil {
		t.Fatal(err)
	}
	w.Write([]byte(`{"fileType":"pdf"}`))
	w, err = zw.Create(testRmDocID + ".pdf")
	if err != nil {
		t.Fatal(err)
	}
	w.Write(payload)
	if err := zw.Close(); err != nil {
		t.Fatal(err)
	}
	return buf.Bytes()
}

func rmDocTestStorage(t *testing.T) *FileSystemStorage {
	t.Helper()
	dir := t.TempDir()
	if err := os.MkdirAll(path.Join(dir, userDir, "test", SyncFolder), 0700); err != nil {
		t.Fatal(err)
	}
	return NewStorage(&config.Config{DataDir: dir})
}

func setRmDocLimits(t *testing.T, packed, unpacked int64) {
	t.Helper()
	oldPacked, oldUnpacked := rmDocMaxSize, rmDocMaxUnpackedSize
	rmDocMaxSize, rmDocMaxUnpackedSize = packed, unpacked
	t.Cleanup(func() { rmDocMaxSize, rmDocMaxUnpackedSize = oldPacked, oldUnpacked })
}

func TestRmDocImportWithinLimits(t *testing.T) {
	if runtime.GOOS == "windows" {
		// Writing .root.history fails with a sharing violation on Windows,
		// independent of the import limits.
		t.Skip("root history update does not work on Windows")
	}
	fs := rmDocTestStorage(t)
	doc, err := fs.createFromRmDoc("test", "", bytes.NewReader(buildRmDoc(t, []byte("%PDF-1.4 small"))))
	if err != nil {
		t.Fatal(err)
	}
	if doc.ID != testRmDocID {
		t.Errorf("doc id = %q, want %q", doc.ID, testRmDocID)
	}
}

func TestRmDocRejectsOversizedUpload(t *testing.T) {
	setRmDocLimits(t, 512, 1<<20)
	fs := rmDocTestStorage(t)
	// random-ish payload so the archive itself is larger than the limit
	payload := make([]byte, 4096)
	for i := range payload {
		payload[i] = byte(i*7 + i/3)
	}
	_, err := fs.createFromRmDoc("test", "", bytes.NewReader(buildRmDoc(t, payload)))
	if err != errRmDocTooLarge {
		t.Fatalf("err = %v, want errRmDocTooLarge", err)
	}
}

func TestRmDocRejectsZipBomb(t *testing.T) {
	setRmDocLimits(t, 1<<20, 64<<10)
	fs := rmDocTestStorage(t)
	// 8 MiB of zeros compresses to a few KiB: small archive, large content
	archive := buildRmDoc(t, make([]byte, 8<<20))
	if int64(len(archive)) > rmDocMaxSize {
		t.Fatalf("test archive is %d bytes, expected it under the packed limit", len(archive))
	}
	_, err := fs.createFromRmDoc("test", "", bytes.NewReader(archive))
	if err != errRmDocTooLarge {
		t.Fatalf("err = %v, want errRmDocTooLarge", err)
	}
}
