FROM golang:1.24-alpine AS build
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY *.go ./
RUN CGO_ENABLED=0 go build -trimpath -o /service-health .

FROM alpine:3.22
RUN adduser -D -u 10001 app
COPY --from=build /service-health /usr/local/bin/service-health
USER app
ENTRYPOINT ["service-health"]
