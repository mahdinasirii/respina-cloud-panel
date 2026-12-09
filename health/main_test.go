package main

import (
	"context"
	"database/sql"
	"errors"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

type readerStub struct{}

func (readerStub) Status(_ context.Context, id int64) (string, error) {
	switch id {
	case 125:
		return "active", nil
	case 126:
		return "suspended", nil
	case 500:
		return "", errors.New("database offline")
	default:
		return "", sql.ErrNoRows
	}
}

func TestHealth(t *testing.T) {
	cases := []struct {
		name, query, body string
		code              int
	}{
		{"liveness", "", `{"status":"healthy"}`, 200},
		{"active", "?service_id=125", `{"status":"healthy","service_id":125,"service_status":"active"}`, 200},
		{"suspended", "?service_id=126", `{"status":"healthy","service_id":126,"service_status":"suspended"}`, 200},
		{"empty", "?service_id=", "invalid_service_id", 400},
		{"text", "?service_id=abc", "invalid_service_id", 400},
		{"zero", "?service_id=0", "invalid_service_id", 400},
		{"negative", "?service_id=-1", "invalid_service_id", 400},
		{"multiple", "?service_id=1&service_id=2", "invalid_service_id", 400},
		{"overflow", "?service_id=999999999999999999999", "invalid_service_id", 400},
		{"not found", "?service_id=404", "service_not_found", 404},
		{"offline", "?service_id=500", "data_source_unavailable", 503},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			rec := httptest.NewRecorder()
			healthHandler(readerStub{})(rec, httptest.NewRequest(http.MethodGet, "/health"+tc.query, nil))
			if rec.Code != tc.code || !strings.Contains(rec.Body.String(), tc.body) {
				t.Fatalf("got %d %s, want %d %s", rec.Code, rec.Body.String(), tc.code, tc.body)
			}
		})
	}
}

func TestRejectsPost(t *testing.T) {
	rec := httptest.NewRecorder()
	healthHandler(readerStub{})(rec, httptest.NewRequest(http.MethodPost, "/health", nil))
	if rec.Code != 405 || rec.Header().Get("Allow") != "GET" {
		t.Fatalf("got code %d and Allow %q", rec.Code, rec.Header().Get("Allow"))
	}
}
