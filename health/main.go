package main

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"log"
	"net/http"
	"net/url"
	"os"
	"os/signal"
	"strconv"
	"strings"
	"syscall"
	"time"

	_ "github.com/lib/pq"
)

type statusReader interface {
	Status(context.Context, int64) (string, error)
}

type databaseReader struct{ db *sql.DB }

func (r databaseReader) Status(ctx context.Context, id int64) (string, error) {
	var status string
	err := r.db.QueryRowContext(ctx, "SELECT status FROM health_service_status WHERE id = $1", id).Scan(&status)
	return status, err
}

type healthResponse struct {
	Status        string `json:"status"`
	ServiceID     int64  `json:"service_id,omitempty"`
	ServiceStatus string `json:"service_status,omitempty"`
}

func writeJSON(w http.ResponseWriter, code int, body any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(code)
	if err := json.NewEncoder(w).Encode(body); err != nil {
		log.Printf("encode response: %v", err)
	}
}

func healthHandler(reader statusReader) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodGet {
			w.Header().Set("Allow", http.MethodGet)
			writeJSON(w, http.StatusMethodNotAllowed, map[string]string{"error": "method_not_allowed"})
			return
		}

		query, err := url.ParseQuery(r.URL.RawQuery)
		if err != nil || len(query["service_id"]) > 1 {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid_service_id"})
			return
		}
		if !query.Has("service_id") {
			writeJSON(w, http.StatusOK, healthResponse{Status: "healthy"})
			return
		}

		raw := query.Get("service_id")
		id, err := strconv.ParseInt(raw, 10, 64)
		if err != nil || id < 1 || strconv.FormatInt(id, 10) != raw {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid_service_id"})
			return
		}
		ctx, cancel := context.WithTimeout(r.Context(), 2*time.Second)
		defer cancel()
		status, err := reader.Status(ctx, id)
		switch {
		case errors.Is(err, sql.ErrNoRows):
			writeJSON(w, http.StatusNotFound, map[string]string{"error": "service_not_found"})
		case err != nil:
			log.Printf("service state lookup failed: %v", err)
			writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": "data_source_unavailable"})
		default:
			writeJSON(w, http.StatusOK, healthResponse{Status: "healthy", ServiceID: id, ServiceStatus: status})
		}
	}
}

func main() {
	password := os.Getenv("HEALTH_DB_PASSWORD")
	if file := os.Getenv("HEALTH_DB_PASSWORD_FILE"); file != "" {
		data, err := os.ReadFile(file)
		if err != nil {
			log.Fatal("could not read health database secret")
		}
		password = strings.TrimRight(string(data), "\r\n")
	}
	if password == "" {
		log.Fatal("a health database password is required")
	}
	host := os.Getenv("HEALTH_DB_HOST")
	if host == "" {
		host = "db:5432"
	}
	sslMode := os.Getenv("HEALTH_DB_SSLMODE")
	if sslMode == "" {
		sslMode = "disable"
	}
	dsn := url.URL{
		Scheme: "postgres", User: url.UserPassword("health_reader", password),
		Host: host, Path: "respina",
		RawQuery: url.Values{"sslmode": {sslMode}, "connect_timeout": {"3"}}.Encode(),
	}
	db, err := sql.Open("postgres", dsn.String())
	if err != nil {
		log.Fatal("cannot configure PostgreSQL connection")
	}
	defer db.Close()
	db.SetMaxOpenConns(4)
	db.SetMaxIdleConns(2)
	db.SetConnMaxLifetime(3 * time.Minute)

	mux := http.NewServeMux()
	mux.HandleFunc("/health", healthHandler(databaseReader{db: db}))
	server := &http.Server{
		Addr: ":8081", Handler: mux, ReadHeaderTimeout: 3 * time.Second,
		ReadTimeout: 5 * time.Second, WriteTimeout: 5 * time.Second, IdleTimeout: 30 * time.Second,
	}

	stop, cancel := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer cancel()
	done := make(chan struct{})
	go func() {
		<-stop.Done()
		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		if err := server.Shutdown(ctx); err != nil {
			log.Printf("shutdown: %v", err)
		}
		close(done)
	}()
	log.Print("health service listening on :8081")
	if err := server.ListenAndServe(); !errors.Is(err, http.ErrServerClosed) {
		log.Fatal(err)
	}
	<-done
}
