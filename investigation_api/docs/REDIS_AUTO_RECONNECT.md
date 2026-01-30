# Redis Auto-Reconnection Feature

## Overview
The Investigation API now includes automatic Redis reconnection capability. If Redis is unavailable at startup or loses connection during runtime, the application will automatically attempt to reconnect at regular intervals.

## How It Works

### Initial Connection Attempt
When the application starts:
1. Attempts to connect to Redis using `EXTERNAL_IP` and `REDIS_PORT` from `.env`
2. If successful: Redis cache is enabled
3. If failed: Application continues without cache, but starts background reconnection attempts

### Background Health Check
A background goroutine runs every 60 seconds (configurable via `GremlinHealthCheckIntervalSeconds`) to:

1. **If Redis is disconnected (`repo.Cache == nil`)**:
   - Attempts to establish a new connection
   - On success: Enables caching and logs reconnection
   - On failure: Logs warning and retries at next interval

2. **If Redis is connected**:
   - Pings Redis to verify connection health
   - If ping fails: Closes old connection and attempts reconnection
   - On success: Restores caching functionality
   - On failure: Logs error and retries at next interval

## Configuration

### Environment Variables (.env)
```bash
EXTERNAL_IP="192.168.5.24"  # Redis server IP
REDIS_PORT=6379              # Redis server port
```

### Config Settings (config.json)
```json
{
  "GremlinHealthCheckIntervalSeconds": 60,  // Health check interval (also used for Redis)
  "RedisCacheTTLMinutes": 30                // Cache TTL when connected
}
```

## Log Messages

### Startup Messages
```
INFO  | Redis cache initialized successfully at 192.168.5.24:6379 with 30min TTL
INFO  | Starting Redis health check with interval: 60s
```

Or if initial connection fails:
```
WARN  | Failed to connect to Redis at 192.168.5.24:6379: ... Will retry in background.
INFO  | Starting Redis health check with interval: 60s
```

### Reconnection Messages
```
INFO  | Redis not connected. Attempting to connect...
INFO  | Reconnected to Redis successfully at 192.168.5.24:6379 with 30min TTL
```

Or if reconnection fails:
```
WARN  | Failed to reconnect to Redis: ... Will retry in 60s
```

### Connection Loss Detection
```
WARN  | Redis connection lost: ... Attempting to reconnect...
INFO  | Reconnected to Redis successfully.
```

## Benefits

1. **Resilience**: Application continues to function even if Redis is temporarily unavailable
2. **Automatic Recovery**: No manual intervention needed when Redis comes back online
3. **Zero Downtime**: Cache functionality is automatically restored when Redis reconnects
4. **Graceful Degradation**: API performance degrades gracefully without cache, but remains functional

## Implementation Details

### Health Check Function
```go
func startRedisHealthCheck(repo *repository.GraphRepository, host string, port string, ttl int) {
    // Runs every 60 seconds (configurable)
    // Checks connection status
    // Attempts reconnection if needed
}
```

### Connection States
1. **Connected**: `repo.Cache != nil` - Caching active
2. **Disconnected**: `repo.Cache == nil` - No caching, reconnection attempts active
3. **Reconnecting**: Temporary state during connection attempt

## Testing Scenarios

### Scenario 1: Redis Down at Startup
1. Start API with Redis offline
2. API starts successfully without cache
3. Every 60s, attempts to connect
4. When Redis comes online, connection is established automatically

### Scenario 2: Redis Connection Lost During Runtime
1. API running with Redis connected
2. Redis goes offline
3. Next health check (within 60s) detects failure
4. Attempts reconnection
5. When Redis is back, reconnects automatically

### Scenario 3: Intermittent Redis Issues
1. Redis experiences intermittent connectivity
2. Health check detects failures and attempts recovery
3. Successful pings keep connection alive
4. Failed pings trigger reconnection logic

## Best Practices

1. **Monitor Logs**: Watch for reconnection messages to identify Redis stability issues
2. **Adjust Interval**: Modify `GremlinHealthCheckIntervalSeconds` based on your needs
   - Lower value (30s): Faster recovery, more frequent checks
   - Higher value (120s): Less overhead, slower recovery
3. **Cache Invalidation**: After reconnection, old cache data is lost (fresh start)
4. **Performance**: During disconnection, expect slower API responses (no cache benefit)

## Future Enhancements

- Separate health check interval for Redis vs Gremlin
- Exponential backoff for reconnection attempts
- Metrics tracking for connection uptime/downtime
- Alert notifications on prolonged disconnections
- Connection pool management
