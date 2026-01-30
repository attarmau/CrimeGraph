# Redis Caching Implementation

## Overview
Redis caching has been integrated into the Investigation API to improve performance by caching Gremlin query results. This reduces database load and improves response times for frequently accessed data.

## Configuration

### Environment Variables (.env)
```bash
EXTERNAL_IP="192.168.5.24"  # Redis server IP
REDIS_PORT=6379              # Redis server port
```

### Cache Settings
- **TTL (Time To Live)**: 30 minutes (configurable in main.go)
- **Storage**: JSON serialized data
- **Fallback**: If Redis is unavailable, the API continues to work without caching

## Cache Key Patterns

The following key patterns are used:

- `person:id:{person_id}` - Person lookup by ID
- Add more patterns as needed for other endpoints

## API Endpoints

### Flush All Cache
Clears all cached entries from Redis.

**Request:**
```bash
POST {{API_SERVER}}/api/v1/cache/flush
```

**Response:**
```json
{
  "message": "Cache flushed successfully",
  "timestamp": "2025-12-29T12:20:00+08:00"
}
```

### Flush Cache by Pattern
Clears cache entries matching a specific pattern.

**Request:**
```bash
POST {{API_SERVER}}/api/v1/cache/flush-pattern?pattern=person:*
```

**Response:**
```json
{
  "message": "Cache pattern flushed successfully",
  "pattern": "person:*",
  "timestamp": "2025-12-29T12:20:00+08:00"
}
```

## Implementation Example

The `GetPersonByID` method demonstrates the caching pattern:

```go
func (r *GraphRepository) GetPersonByID(personID string) ([]map[string]interface{}, error) {
    ctx := context.Background()
    cacheKey := fmt.Sprintf("person:id:%s", personID)
    
    // 1. Try to get from cache
    if cached, found := r.getCached(ctx, cacheKey); found {
        // Return cached data
        return convertCachedData(cached), nil
    }
    
    // 2. Cache miss - query Gremlin
    results := queryGremlin()
    
    // 3. Store in cache for future requests
    r.setCached(ctx, cacheKey, results)
    
    return results, nil
}
```

## Adding Cache to Other Methods

To add caching to other Gremlin methods:

1. **Define a cache key pattern**
   ```go
   cacheKey := fmt.Sprintf("entity:type:%s", entityID)
   ```

2. **Check cache before querying**
   ```go
   if cached, found := r.getCached(ctx, cacheKey); found {
       return convertCachedData(cached), nil
   }
   ```

3. **Store results after querying**
   ```go
   r.setCached(ctx, cacheKey, results)
   ```

## Cache Invalidation Strategy

### Automatic Invalidation
- All cached entries expire after 30 minutes (TTL)

### Manual Invalidation
- Use `/cache/flush` to clear all cache
- Use `/cache/flush-pattern?pattern=person:*` to clear specific patterns
- Call flush after data mutations (updates, deletes)

### Recommended Patterns
- Flush `person:*` after updating person properties
- Flush `vehicle:*` after vehicle data changes
- Flush all cache after bulk data imports

## Performance Benefits

- **Reduced Gremlin Load**: Frequently accessed data is served from Redis
- **Faster Response Times**: Redis lookups are typically < 1ms
- **Scalability**: Reduces database connections and query load
- **Resilience**: API continues to work if Redis is unavailable

## Monitoring

Check Redis connection status in application logs:
```
INFO  | Redis cache initialized successfully at 192.168.5.24:6379 with 30min TTL
```

If Redis is unavailable:
```
WARN  | Failed to connect to Redis at 192.168.5.24:6379: ... Continuing without cache.
```

## Best Practices

1. **Cache Read-Heavy Endpoints**: Focus on frequently accessed, rarely changed data
2. **Use Descriptive Keys**: Follow the pattern `entity:operation:identifier`
3. **Invalidate on Mutations**: Clear relevant cache after updates
4. **Monitor Cache Hit Rate**: Track how often cache is used vs. database queries
5. **Set Appropriate TTL**: Balance freshness vs. performance (currently 30 min)

## Future Enhancements

- Add cache hit/miss metrics
- Implement cache warming for critical data
- Add cache statistics endpoint
- Support for cache compression
- Distributed caching for multi-instance deployments
