package fs

import (
	"archive/zip"
	"bytes"
	"errors"
	"io"
	"os"

	"github.com/ddvk/rmfakecloud/internal/storage/models"
)

// Limits for .rmdoc archives uploaded through the web UI. They are variables
// so tests can lower them.
var (
	// rmDocMaxSize caps the archive as uploaded.
	rmDocMaxSize int64 = 1 << 30 // 1 GiB
	// rmDocMaxUnpackedSize caps the sum of all entries once decompressed,
	// so a small archive cannot expand into a large one (zip bomb).
	rmDocMaxUnpackedSize int64 = 4 << 30 // 4 GiB
	// rmDocMaxJSONSize caps the .metadata and .content entries, which are
	// read into memory to be parsed.
	rmDocMaxJSONSize int64 = 16 << 20 // 16 MiB
)

var errRmDocTooLarge = errors.New("rmdoc: archive is larger than the server accepts")

// unpackBudget counts the decompressed bytes read from one archive. The size
// a zip entry declares is not trusted: every read goes through a limit.
type unpackBudget struct {
	remaining int64
}

func newUnpackBudget(limit int64) *unpackBudget {
	return &unpackBudget{remaining: limit}
}

// copyEntry copies at most limit bytes of the entry to w, and fails when the
// entry is larger than limit or than what is left of the budget.
func (b *unpackBudget) copyEntry(f *zip.File, w io.Writer, limit int64) (int64, error) {
	if limit > b.remaining {
		limit = b.remaining
	}
	rc, err := f.Open()
	if err != nil {
		return 0, err
	}
	defer rc.Close()

	n, err := io.Copy(w, io.LimitReader(rc, limit+1))
	if err != nil {
		return n, err
	}
	if n > limit {
		return n, errRmDocTooLarge
	}
	b.remaining -= n
	return n, nil
}

// readSmall reads a JSON entry into memory.
func (b *unpackBudget) readSmall(f *zip.File) ([]byte, error) {
	var buf bytes.Buffer
	if _, err := b.copyEntry(f, &buf, rmDocMaxJSONSize); err != nil {
		return nil, err
	}
	return buf.Bytes(), nil
}

// storeEntry decompresses the entry to a temporary file, hashes it and writes
// it to blob storage, without holding it in memory.
func (b *unpackBudget) storeEntry(f *zip.File, blobs *LocalBlobStorage) (hash string, size int64, err error) {
	tmp, err := os.CreateTemp("", "rmdoc-entry-*")
	if err != nil {
		return "", 0, err
	}
	defer os.Remove(tmp.Name())
	defer tmp.Close()

	if _, err = b.copyEntry(f, tmp, b.remaining); err != nil {
		return "", 0, err
	}
	if _, err = tmp.Seek(0, io.SeekStart); err != nil {
		return "", 0, err
	}
	hash, size, err = models.Hash(tmp)
	if err != nil {
		return "", 0, err
	}
	if _, err = tmp.Seek(0, io.SeekStart); err != nil {
		return "", 0, err
	}
	if err = blobs.Write(hash, tmp); err != nil {
		return "", 0, err
	}
	return hash, size, nil
}
