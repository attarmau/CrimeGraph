package handlers

import (
	"context"
	"investigation-api/repository"
	"time"

	"github.com/gin-gonic/gin"
)

// FlushCache clears all Redis cache entries
func FlushCache(cache *repository.RedisCache) gin.HandlerFunc {
	return func(c *gin.Context) {
		if cache == nil {
			c.JSON(503, gin.H{"error": "Cache not available"})
			return
		}

		ctx := context.Background()
		err := cache.FlushAll(ctx)
		if err != nil {
			c.JSON(500, gin.H{"error": "Failed to flush cache", "details": err.Error()})
			return
		}

		c.JSON(200, gin.H{
			"message":   "Cache flushed successfully",
			"timestamp": time.Now().Format(time.RFC3339),
		})
	}
}

// FlushCachePattern clears cache entries matching a pattern
func FlushCachePattern(cache *repository.RedisCache) gin.HandlerFunc {
	return func(c *gin.Context) {
		if cache == nil {
			c.JSON(503, gin.H{"error": "Cache not available"})
			return
		}

		pattern := c.Query("pattern")
		if pattern == "" {
			c.JSON(400, gin.H{"error": "Pattern query parameter is required"})
			return
		}

		ctx := context.Background()
		err := cache.FlushPattern(ctx, pattern)
		if err != nil {
			c.JSON(500, gin.H{"error": "Failed to flush cache pattern", "details": err.Error()})
			return
		}

		c.JSON(200, gin.H{
			"message":   "Cache pattern flushed successfully",
			"pattern":   pattern,
			"timestamp": time.Now().Format(time.RFC3339),
		})
	}
}
