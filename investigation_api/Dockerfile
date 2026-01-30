# -----------------------------------------------------------------
# Stage 1: The Build Stage
# Uses the full Go image to compile the application.
# -----------------------------------------------------------------
FROM golang:1.25.1-alpine3.22 AS builder

# Enable static compilation (CGO_ENABLED=0) for maximum portability
ENV CGO_ENABLED=0 

# Optional: Install curl in the BUILDER stage if your GO build needs it 
# (e.g., fetching a dependency via curl). If not, you can remove this.
#RUN apk add --no-cache curl

# Set working directory for the source code
WORKDIR /src/

# Copy dependency files first to utilize Docker's build cache
COPY go.mod go.sum ./
# Download dependencies
RUN go mod download

# Copy application source code and the config file
COPY . .

# Build the final static binary
# We explicitly name the output binary 'godocker' as used in your CMD
RUN go build -ldflags "-s -w" -o /godocker ./main.go

# -----------------------------------------------------------------
# Stage 2: The Final / Minimal Runtime Stage
# Uses a minimal base image (alpine) for security and small size.
# -----------------------------------------------------------------
FROM alpine:3.22

# or if your application needs it at runtime. This uses the efficient --no-cache flag.
RUN apk add --no-cache curl

# FIX: Set the working directory where Viper expects config.json to be found.
WORKDIR /opt/gola/

# Security Best Practice: Create a non-root user
# Note: This is done before installing packages if you were using a Debian/Ubuntu base, 
# but for Alpine with apk, this order is fine.
RUN addgroup -g 1000 appuser && adduser -u 1000 -G appuser -s /bin/sh -D appuser

# Create and set permissions for the volume-mounted logs folder
# Set permissions to 755 (owner R/W/X, group R/X, others R/X) for security.
RUN mkdir -p /app/logs && chown -R appuser:appuser /app/logs && chmod -R 755 /app/logs

# Apply correct ownership to the working directory before copying files
RUN chown -R appuser:appuser /opt/gola/ && chmod -R 755 /opt/gola/

# 7. Set the required environment variable
ENV APP_ENV=production

# Copy configuration files
COPY *.json .
COPY .env.production .env

# Copy the final compiled binary from the builder stage
COPY --from=builder /godocker /usr/local/bin/godocker

# Switch to the non-root user
USER appuser

# Tells Docker which network port your container listens on
<<<<<<< HEAD
EXPOSE 8056
=======
EXPOSE 9101
>>>>>>> a36ca16 (investigation)

# Specifies the executable command that runs when the container starts
CMD [ "/usr/local/bin/godocker" ]