// main.go - Update with new routes
package main

import (
<<<<<<< HEAD
	"context"
=======
>>>>>>> a36ca16 (investigation)
	"fmt"
	"io"
	"log"
	"os"
	"strconv"
	"strings"
<<<<<<< HEAD
	"sync"
=======
>>>>>>> a36ca16 (investigation)
	"time"

	gremlingo "github.com/apache/tinkerpop/gremlin-go/v3/driver"
	"github.com/fatih/color"
	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"

	"investigation-api/handlers"
	"investigation-api/repository"

	"github.com/sirupsen/logrus"
	"github.com/spf13/viper"
	"gopkg.in/natefinch/lumberjack.v2"
)

// Log is the global logger for the application.
var logger *logrus.Logger

// CustomFormatter is a logrus.Formatter that adds color to the level name
type CustomFormatter struct{}

// Format is a method to format the log entry

func (f *CustomFormatter) Format(entry *logrus.Entry) ([]byte, error) {
	var levelColor *color.Color

	switch entry.Level {
	case logrus.DebugLevel:
		levelColor = color.New(color.FgCyan)
	case logrus.InfoLevel:
		levelColor = color.New(color.FgGreen)
	case logrus.WarnLevel:
		levelColor = color.New(color.FgYellow)
	case logrus.ErrorLevel, logrus.FatalLevel, logrus.PanicLevel:
		levelColor = color.New(color.FgRed)
	default:
		levelColor = color.New(color.FgWhite)
	}

	level := levelColor.Sprintf("%-8s", entry.Level.String())
	return []byte(fmt.Sprintf("%s | %s | %s\n", entry.Time.Format("2006-01-02 15:04:05"), level, entry.Message)), nil
}

func InitializeLogging(outputPath string) {
	Formatter := new(logrus.TextFormatter)
	// You can change the Timestamp format. But you have to use the same date and time.
	// "2006-02-02 15:04:06" Works. If you change any digit, it won't work
	// ie "Mon Jan 2 15:04:05 MST 2006" is the reference time. You can't change it
	Formatter.TimestampFormat = "02-01-2006 15:04:05"
	Formatter.FullTimestamp = true
	//logrus.SetFormatter(Formatter)
	logrus.SetFormatter(&CustomFormatter{})

	// Set the Lumberjack logger
	lumberjackLogger := &lumberjack.Logger{
		Filename:   outputPath,
		MaxSize:    10,
		MaxBackups: 3,
		MaxAge:     3,
		LocalTime:  true,
	}
	mw := io.MultiWriter(os.Stdout, lumberjackLogger)
	logrus.SetOutput(mw)
}

// Helper function to read environment variables with fallback

func getEnv(key, fallback string) string {
	if value, exists := os.LookupEnv(key); exists {
		return value
	}
	return fallback
}

func initViper() {
	// 1. Determine the environment
	env := os.Getenv("APP_ENV")

	// 2. Set up base Viper configuration
	viper.SetConfigType("json")
	viper.AddConfigPath(".")
	viper.SetEnvPrefix("investigation_api")
	viper.AutomaticEnv()
	viper.SetEnvKeyReplacer(strings.NewReplacer(".", "_"))

	// 3. Attempt to read the environment-specific config file
	if env != "" {
		configName := fmt.Sprintf("config.%s", env)
		viper.SetConfigName(configName)
		log.Printf("Attempting to load environment config: %s.json", configName)

		// Try to read the specific config file
		err := viper.ReadInConfig()
		if err == nil {
			log.Println("Successfully loaded environment-specific configuration.")
			return // Success: specific config loaded, exit the function
		}

		// If an error occurred, specifically check if it's a "file not found" error
		// and log a warning, but DO NOT panic yet.
		if _, ok := err.(viper.ConfigFileNotFoundError); ok {
			log.Printf("Warning: Specific config file '%s.json' not found. Falling back to 'config.json'.", configName)
		} else {
			// If it's another error (e.g., parsing/format issue), then we still panic.
			panic(fmt.Errorf("error reading environment config file '%s.json': %w", configName, err))
		}
	}

	// 4. Default to reading config.json
	viper.SetConfigName("config")
	log.Println("Loading default configuration: config.json")

	// Read the default config. If this fails, we panic, as no config is available.
	err := viper.ReadInConfig()
	if err != nil {
		panic(fmt.Errorf("unable to initialize viper: failed to read default config.json: %w", err))
	}

	log.Println("Viper config initialized successfully from default file.")
}

func init() {
	// New: Load .env file first
	err := godotenv.Load()
	if err != nil {
		// Log a warning if the file isn't found, but don't panic
		// This allows the app to run without a .env file (e.g., in production)
		log.Println("Note: Could not load .env file. Falling back to system environment variables.")
	}
}

// RateLimitMiddleware enforces request limits per IP
func RateLimitMiddleware() gin.HandlerFunc {
	type clientReq struct {
		count     int
		startTime time.Time
	}
	var clients = make(map[string]*clientReq)
	var mu sync.Mutex

	maxReqs := viper.GetInt("RateLimiter.MaxRequests")
	windowSecs := viper.GetInt("RateLimiter.TimeWindowSeconds")

	if maxReqs == 0 {
		maxReqs = 300
	}
	if windowSecs == 0 {
		windowSecs = 60
	}

	window := time.Duration(windowSecs) * time.Second

	return func(c *gin.Context) {
		ip := c.ClientIP()
		mu.Lock()
		defer mu.Unlock()

		client, exists := clients[ip]
		if !exists {
			clients[ip] = &clientReq{count: 1, startTime: time.Now()}
			c.Next()
			return
		}

		if time.Since(client.startTime) > window {
			client.count = 1
			client.startTime = time.Now()
			c.Next()
			return
		}

		if client.count >= maxReqs {
			c.AbortWithStatusJSON(429, gin.H{"error": "Too many requests"})
			return
		}

		client.count++
		c.Next()
	}
}

// startGremlinHealthCheck periodically checks connectivity and reconnects if needed
func startGremlinHealthCheck(repo *repository.GraphRepository, url string) {
	interval := viper.GetInt("GremlinHealthCheckIntervalSeconds")
	if interval <= 0 {
		interval = 60
	}
	logger.Infof("Starting Gremlin health check with interval: %ds", interval)

	ticker := time.NewTicker(time.Duration(interval) * time.Second)
	go func() {
		for range ticker.C {
			// Try a lightweight query to check connection
			//fmt.Println("Checking Gremlin connection...")
			_, err := repo.Client.Submit("g.inject(1)", nil)
			if err != nil {
				logger.Warnf("Gremlin server connection lost: %v. Attempting to reconnect...", err)
				newClient, err := gremlingo.NewClient(url,
					func(settings *gremlingo.ClientSettings) {
						settings.TraversalSource = "g"
					})

				if err == nil {
					// Close old client if it exists and isn't nil
					if repo.Client != nil {
						repo.Client.Close()
					}
					repo.Client = newClient
					logger.Info("Reconnected to Gremlin server successfully.")
				} else {
					logger.Errorf("Failed to reconnect to Gremlin server: %v", err)
				}
			}
		}
	}()
}

// startRedisHealthCheck periodically checks Redis connectivity and reconnects if needed
func startRedisHealthCheck(repo *repository.GraphRepository, host string, port string, ttl int) {
	interval := viper.GetInt("RedisHealthCheckIntervalSeconds")
	if interval <= 0 {
		interval = 60
	}
	logger.Infof("Starting Redis health check with interval: %ds", interval)

	ticker := time.NewTicker(time.Duration(interval) * time.Second)
	go func() {
		for range ticker.C {
			// Check if Redis is connected
			if repo.Cache == nil {
				logger.Info("Redis not connected. Attempting to connect...")
				newCache, err := repository.NewRedisCache(host, port, ttl)
				if err == nil {
					repo.Cache = newCache
					logger.Infof("Reconnected to Redis successfully at %s:%s with %dmin TTL", host, port, ttl)
				} else {
					logger.Warnf("Failed to reconnect to Redis: %v. Will retry in %ds", err, interval)
				}
			} else {
				// Test existing connection
				ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
				err := repo.Cache.Client.Ping(ctx).Err()
				cancel()

				if err != nil {
					logger.Warnf("Redis connection lost: %v. Attempting to reconnect...", err)
					repo.Cache.Close()
					repo.Cache = nil

					newCache, err := repository.NewRedisCache(host, port, ttl)
					if err == nil {
						repo.Cache = newCache
						logger.Info("Reconnected to Redis successfully.")
					} else {
						logger.Errorf("Failed to reconnect to Redis: %v", err)
					}
				}
			}
		}
	}()
}

func main() {
	initViper()

	fmt.Printf("APP_LOG=%v\n", viper.GetString("APP_LOG"))

	InitializeLogging(viper.GetString("APP_LOG"))
	logger = logrus.StandardLogger()

	// Get port from environment variable or use default
	//port := getEnv("PORT", "8580")
	port := viper.GetString("ListenPort")

	// Validate port number
	if _, err := strconv.Atoi(port); err != nil {
		logger.Fatalf("Invalid port number: %s", port)
	}

	API_VERSION := viper.GetString("API_VERSION")
	JANUSGRAPH_URL := os.Getenv("JANUSGRAPH_URL")

	if JANUSGRAPH_URL == "" {
		logger.Fatalf("JANUSGRAPH_URL is not set")
	}

	logger.Infof("JANUSGRAPH_URL=%s, API_VERSION=%s", JANUSGRAPH_URL, API_VERSION)

	client, err := gremlingo.NewClient(JANUSGRAPH_URL,
		func(settings *gremlingo.ClientSettings) {
			settings.TraversalSource = "g"
		})
	if err != nil {
		log.Fatalf("Failed to connect to JanusGraph: %v", err)
	}
	defer client.Close()

	repo := &repository.GraphRepository{Client: client}

	// Start background health check
	startGremlinHealthCheck(repo, JANUSGRAPH_URL)

	// Initialize Postgres Repository
	dbHost := getEnv("DB_HOST", "localhost")
	dbPort := getEnv("DB_PORT", "5432")
	dbUser := getEnv("DB_USER", "postgres")
	dbPass := getEnv("DB_PASS", "postgres")
	dbName := getEnv("DB_NAME", "link_analysis")

	dbRepo, err := repository.NewDBRepository(dbHost, dbPort, dbUser, dbPass, dbName)
	if err != nil {
		logger.Errorf("Failed to connect to Postgres: %v. Continuing without DB logging.", err)
	}

	// Initialize Redis Cache
	redisHost := getEnv("EXTERNAL_IP", "localhost")
	redisPort := getEnv("REDIS_PORT", "6379")
	redisTTL := viper.GetInt("RedisCacheTTLMinutes")
	if redisTTL <= 0 {
		redisTTL = 30 // default 30 minutes
	}

	redisCache, err := repository.NewRedisCache(redisHost, redisPort, redisTTL)
	if err != nil {
		logger.Warnf("Failed to connect to Redis at %s:%s: %v. Will retry in background.", redisHost, redisPort, err)
		redisCache = nil
	} else {
		logger.Infof("Redis cache initialized successfully at %s:%s with %dmin TTL", redisHost, redisPort, redisTTL)
		repo.Cache = redisCache
	}

	// Start background health check for Redis (will attempt reconnection if needed)
	startRedisHealthCheck(repo, redisHost, redisPort, redisTTL)

	// Ensure Redis is closed on shutdown if it exists
	defer func() {
		if repo.Cache != nil {
			repo.Cache.Close()
		}
	}()

	r := gin.Default()

	// Add Rate Limiter Middleware
	r.Use(RateLimitMiddleware())

	// CORS Configuration
	r.Use(cors.New(cors.Config{
		AllowOrigins:     []string{"*"},
		AllowMethods:     []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Accept", "Authorization"},
		ExposeHeaders:    []string{"Content-Length"},
		AllowCredentials: true,
		MaxAge:           12 * time.Hour,
	}))

	r.GET("/health", handlers.HealthCheck(repo))
	r.GET("/liveness", func(c *gin.Context) {
		c.JSON(200, gin.H{"message": viper.GetString("APP_NAME") + " Active"})
	})

	// Serve the UI
	r.Static("/ui", "./ui")

	api := r.Group(API_VERSION)
	{
		// =========================================================
		// PHASE 1: TARGET IDENTIFICATION
		// =========================================================
		phase1 := api.Group("/investigation/phase1")
		{
			// Target Overview
			phase1.GET("/overview/:person_id", handlers.GetTargetOverview(repo, dbRepo))

			// Network Visualization
			phase1.GET("/network-graph/:person_id", handlers.GetPersonNetworkGraph(repo, dbRepo))
			phase1.GET("/entity-network-graph/:id", handlers.GetEntityNetworkGraph(repo, dbRepo))

			// Degree Analysis
			phase1.GET("/degree-analysis/:person_id", handlers.GetDegreeAnalysis(repo, dbRepo))

			// Entity Timeline
			phase1.GET("/timeline/:person_id", handlers.GetEntityTimeline(repo))

			// Direct Connections (existing)
			phase1.GET("/connections/:person_id", handlers.GetConnections(repo))
		}

		// =========================================================
		// PHASE 2: PATTERN ANALYSIS
		// =========================================================
		phase2 := api.Group("/investigation/phase2")
		{
			// Communication Analysis
			phase2.GET("/communication-patterns/:person_id", handlers.GetCommunicationPatterns(repo, dbRepo))

			// Location Analysis
			phase2.GET("/location-patterns/:person_id", handlers.GetLocationPatterns(repo, dbRepo))

			// Temporal Analysis
			phase2.GET("/temporal-patterns/:person_id", handlers.GetTemporalPatterns(repo))

			// Association Patterns
			phase2.GET("/association-patterns/:person_id", handlers.GetAssociationPatterns(repo))

			// Parking History
			phase2.GET("/parking-history/:person_id", handlers.GetParkings(repo))

			// Stalking Patterns
			phase2.GET("/stalking-patterns", handlers.GetStalkingPatterns(repo, dbRepo))

			// Co-conspirators
			phase2.GET("/co-conspirators", handlers.GetCoConspirators(repo, dbRepo))

			// Connected Cells (Community Discovery)
			phase2.GET("/connected-cells", handlers.GetConnectedCells(repo, dbRepo))

			// Call Logs (existing)
			//phase2.GET("/calls/:person_id", handlers.GetCalls(repo))

			// Parking History (existing)
			//phase2.GET("/parking-history/:person_id", handlers.GetParkings(repo))
		}

		// =========================================================
		// PHASE 3: RISK SCORING
		// =========================================================
		phase3 := api.Group("/investigation/phase3")
		{
			// Risk Assessment
			phase3.GET("/risk-assessment/:person_id", handlers.GetRiskAssessment(repo, dbRepo))

			// Comparative Analysis
			phase3.GET("/comparative-analysis/:person_id", handlers.GetComparativeAnalysis(repo))

			// Missions (existing)
			//phase3.GET("/missions/:person_id", handlers.GetMissions(repo))
		}

		// =========================================================
		// DASHBOARD ENDPOINTS
		// =========================================================
		dashboard := api.Group("/dashboard")
		{
			// Summary Statistics
			dashboard.GET("/summary", handlers.GetDashboardSummary(repo))

			// High Risk Targets
			dashboard.GET("/high-risk-targets", handlers.GetHighRiskTargets(repo))

			// Network Overview
			dashboard.GET("/network-overview", handlers.GetNetworkOverview(repo))

<<<<<<< HEAD
			// Centrality Analysis
			dashboard.GET("/centrality", handlers.GetCentralityAnalysis(repo))
			dashboard.GET("/centrality/insights", handlers.GetCentralityInsights(repo))
			dashboard.POST("/centrality/refresh", handlers.RefreshCentrality(repo))

			// Clustering Coefficient
			dashboard.GET("/clustering-coefficient", handlers.GetClusteringCoefficient(repo))
			dashboard.POST("/clustering-coefficient/refresh", handlers.RefreshClusteringCoefficient(repo))

			// Analytical Rankings
			dashboard.GET("/top-visited-places", handlers.GetTopVisitedPlaces(repo))
			dashboard.GET("/top-influencers", handlers.GetTopInfluencers(repo))

			// Recent Investigations
			//dashboard.GET("/recent-investigations", handlers.GetRecentInvestigations(repo))

		}

		// =========================================================
		// EXISTING ENDPOINTS (for backward compatibility)
		// =========================================================
		api.GET("/person/:person_id/connections", handlers.GetConnections(repo))
		api.GET("/person/:person_id/calls", handlers.GetCalls(repo, dbRepo))
		api.GET("/person/:person_id/missions", handlers.GetMissions(repo))
		api.GET("/entities/:label", handlers.GetEntities(repo))
		api.GET("/person/:person_id", handlers.GetPersonByID(repo))
		api.GET("/person/telephone/:telephone_number", handlers.GetPersonByTelephone(repo))
		api.GET("/person/:person_id/imsi", handlers.GetPersonIMSI(repo))
		api.GET("/person/:person_id/imei", handlers.GetPersonIMEI(repo))
		api.GET("/person/:person_id/msisdn", handlers.GetPersonMSISDN(repo))
		api.GET("/person/:person_id/projects", handlers.GetPersonProjects(repo))
		api.GET("/person/:person_id/places", handlers.GetPersonPlaces(repo))
		api.GET("/person/:person_id/vehicles", handlers.GetPersonVehicles(repo))
		api.GET("/person/:person_id/relationships", handlers.GetPersonRelationships(repo, dbRepo))
		api.GET("/person/:person_id/relationship/:target_id", handlers.GetRelationshipDetails(repo))
		api.GET("/location/:entity_label/:pg_id/occupants", handlers.GetLocationOccupants(repo))
<<<<<<< HEAD
		api.GET("/person/:person_id/all-parking-history", handlers.GetParkings(repo))
		api.GET("/person/:person_id/path-to/:target_id", handlers.GetShortestPath(repo, dbRepo))
		api.PATCH("/person/:person_id/property", handlers.SetPersonProperty(repo, dbRepo))
		api.GET("/activity-logs", handlers.GetActivityLogs(dbRepo))

		// Cache Management
		api.POST("/cache/flush", handlers.FlushCache(redisCache))
		api.POST("/cache/flush-pattern", handlers.FlushCachePattern(redisCache))

		// Settings - Node Configuration
		api.GET("/settings/node-configs", handlers.GetNodeConfigs(dbRepo))
		api.POST("/settings/node-configs", handlers.SaveNodeConfigs(dbRepo))

		//api.GET("/person/:person_id/all-parking-history", handlers.GetParkings(repo))

	}

	r.Run(":" + port)
}
