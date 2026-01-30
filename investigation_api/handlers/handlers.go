package handlers

import (
	"fmt"
	"investigation-api/repository" // Use your actual module name here
	"strconv"
	"time"

	"investigation-api/models"

	"github.com/gin-gonic/gin"
	"github.com/sirupsen/logrus"
	"github.com/spf13/viper"
)

// Helper to log activity to DB
func logActivity(dbRepo *repository.DBRepository, action, personID, details string) {
	if dbRepo == nil {
		return
	}
	err := dbRepo.CreateActivityLog(&models.ActivityLog{
		Action:   action,
		PersonID: personID,
		Details:  details,
	})
	if err != nil {
		logrus.Errorf("Failed to log activity to DB: %v", err)
	}
}

// Phase 1: Identification
func GetConnections(repo *repository.GraphRepository) gin.HandlerFunc {
	return func(c *gin.Context) {
		id := c.Param("person_id")
		results, err := repo.GetFullConnections(id) // Ensure this exists in repo
		if err != nil {
			c.JSON(500, gin.H{"error": err.Error()})
			return
		}
		c.JSON(200, results)
	}
}

// Phase 2: Pattern Analysis - Parking
func GetParkings(repo *repository.GraphRepository) gin.HandlerFunc {
	return func(c *gin.Context) {
		id := c.Param("person_id")
		results, err := repo.GetParkingHistory(id)
		if err != nil {
			c.JSON(500, gin.H{"error": err.Error()})
			return
		}
		c.JSON(200, results)
	}
}

// Phase 2: Pattern Analysis - Calls
func GetCalls(repo *repository.GraphRepository, dbRepo *repository.DBRepository) gin.HandlerFunc {
	return func(c *gin.Context) {
		id := c.Param("person_id")
		logrus.Infof("Investigator action: retrieved call logs for person %s", id)
		logActivity(dbRepo, "retrieved call logs", id, "")
		results, err := repo.GetCallLogs(id)
		if err != nil {
			c.JSON(500, gin.H{"error": err.Error()})
			return
		}
		c.JSON(200, results)
	}
}

// Phase 3: Risk Scoring - Missions
func GetMissions(repo *repository.GraphRepository) gin.HandlerFunc {
	return func(c *gin.Context) {
		id := c.Param("person_id")
		results, err := repo.GetMissions(id)
		if err != nil {
			c.JSON(500, gin.H{"error": err.Error()})
			return
		}
		c.JSON(200, results)
	}
}

// Phase 1: Identification - Generic Entities
func GetEntities(repo *repository.GraphRepository) gin.HandlerFunc {
	return func(c *gin.Context) {
		label := c.Param("label")

		// Default values match activity_logs style
		page := 1
		limit := 100

		if p, err := strconv.Atoi(c.Query("page")); err == nil && p > 0 {
			page = p
		}

		if l, err := strconv.Atoi(c.Query("limit")); err == nil && l > 0 {
			limit = l
		}

		// Calculate offset from page
		offset := (page - 1) * limit

		// Allow explicit offset override (supports legacy/direct usage)
		if o, err := strconv.Atoi(c.Query("offset")); err == nil && o >= 0 {
			offset = o
		}

		results, err := repo.GetEntities(label, limit, offset)
		if err != nil {
			c.JSON(500, gin.H{"error": err.Error()})
			return
		}
		c.JSON(200, results)
	}
}

// Person Lookup
func GetPersonByID(repo *repository.GraphRepository) gin.HandlerFunc {
	return func(c *gin.Context) {
		id := c.Param("person_id")
		results, err := repo.GetPersonByID(id)
		if err != nil {
			c.JSON(500, gin.H{"error": err.Error()})
			return
		}
		if len(results) == 0 {
			c.JSON(404, gin.H{"error": "Person not found"})
			return
		}
		c.JSON(200, results[0])
	}
}

func GetPersonByTelephone(repo *repository.GraphRepository) gin.HandlerFunc {
	return func(c *gin.Context) {
		tel := c.Param("telephone_number")
		results, err := repo.GetPersonByTelephone(tel)
		if err != nil {
			c.JSON(500, gin.H{"error": err.Error()})
			return
		}
		if len(results) == 0 {
			c.JSON(404, gin.H{"error": "Person not found"})
			return
		}
		c.JSON(200, results[0])
	}
}

// Direct Relationships wrappers
func GetPersonIMSI(repo *repository.GraphRepository) gin.HandlerFunc {
	return func(c *gin.Context) {
		id := c.Param("person_id")
		// Use the optimized method that includes Telco details
		results, err := repo.GetPersonIMSIs(id)
		if err != nil {
			c.JSON(500, gin.H{"error": err.Error()})
			return
		}
		c.JSON(200, results)
	}
}

func GetPersonIMEI(repo *repository.GraphRepository) gin.HandlerFunc {
	return func(c *gin.Context) {
		id := c.Param("person_id")
		results, err := repo.GetDirectRelationships(id, "HAS_IMEI", "imei")
		if err != nil {
			c.JSON(500, gin.H{"error": err.Error()})
			return
		}
		c.JSON(200, results)
	}
}

func GetPersonMSISDN(repo *repository.GraphRepository) gin.HandlerFunc {
	return func(c *gin.Context) {
		id := c.Param("person_id")
		results, err := repo.GetDirectRelationships(id, "HAS_MSISDN", "msisdn")
		if err != nil {
			c.JSON(500, gin.H{"error": err.Error()})
			return
		}
		c.JSON(200, results)
	}
}

func GetPersonProjects(repo *repository.GraphRepository) gin.HandlerFunc {
	return func(c *gin.Context) {
		id := c.Param("person_id")
		results, err := repo.GetDirectRelationships(id, "WORKS_ON", "project")
		if err != nil {
			c.JSON(500, gin.H{"error": err.Error()})
			return
		}
		c.JSON(200, results)
	}
}

func GetPersonPlaces(repo *repository.GraphRepository) gin.HandlerFunc {
	return func(c *gin.Context) {
		id := c.Param("person_id")
		results, err := repo.GetDirectRelationships(id, "VISITED", "place")
		if err != nil {
			c.JSON(500, gin.H{"error": err.Error()})
			return
		}
		c.JSON(200, results)
	}
}

// Person Vehicles
func GetPersonVehicles(repo *repository.GraphRepository) gin.HandlerFunc {
	return func(c *gin.Context) {
		id := c.Param("person_id")
		results, err := repo.GetPersonVehicles(id)
		if err != nil {
			c.JSON(500, gin.H{"error": err.Error()})
			return
		}
		c.JSON(200, results)
	}
}

// Complex Relationships
func GetPersonRelationships(repo *repository.GraphRepository, dbRepo *repository.DBRepository) gin.HandlerFunc {
	return func(c *gin.Context) {
		id := c.Param("person_id")
		logrus.Infof("Investigator action: retrieved relationships for person %s", id)
		logActivity(dbRepo, "retrieved relationships", id, "")
		results, err := repo.GetPersonRelationships(id)
		if err != nil {
			c.JSON(500, gin.H{"error": err.Error()})
			return
		}
		if len(results) == 0 {
			// Check if person exists
			person, _ := repo.GetPersonByID(id)
			if len(person) == 0 {
				c.JSON(404, gin.H{"error": "Person not found"})
				return
			}
		}
		c.JSON(200, results)
	}
}

func GetRelationshipDetails(repo *repository.GraphRepository) gin.HandlerFunc {
	return func(c *gin.Context) {
		idA := c.Param("person_id")
		idB := c.Param("target_id")
		results, err := repo.GetRelationshipDetails(idA, idB)
		if err != nil {
			c.JSON(500, gin.H{"error": err.Error()})
			return
		}
		c.JSON(200, results)
	}
}

// Location Occupants
func GetLocationOccupants(repo *repository.GraphRepository) gin.HandlerFunc {
	return func(c *gin.Context) {
		label := c.Param("entity_label")
		id := c.Param("pg_id")
		timeFilter := c.Query("at_time")

		results, err := repo.GetLocationOccupants(label, id, timeFilter)
		if err != nil {
			c.JSON(500, gin.H{"error": err.Error()})
			return
		}
		c.JSON(200, results)
	}
}

// =========================================================
// PHASE 1: TARGET IDENTIFICATION HANDLERS
// =========================================================

func GetTargetOverview(repo *repository.GraphRepository, dbRepo *repository.DBRepository) gin.HandlerFunc {
	return func(c *gin.Context) {
		id := c.Param("person_id")
		logrus.Infof("Investigator action: viewed overview for person %s", id)
		logActivity(dbRepo, "viewed overview", id, "")
		results, err := repo.GetTargetOverview(id)
		if err != nil {
			c.JSON(500, gin.H{"error": err.Error()})
			return
		}
		if results == nil {
			c.JSON(404, gin.H{"error": "Person not found"})
			return
		}
		c.JSON(200, results)
	}
}

func GetPersonNetworkGraph(repo *repository.GraphRepository, dbRepo *repository.DBRepository) gin.HandlerFunc {
	return func(c *gin.Context) {
		id := c.Param("person_id")
		depthStr := c.DefaultQuery("depth", "1")
		logrus.Infof("Investigator action: viewed network graph for person %s (depth: %s)", id, depthStr)
		logActivity(dbRepo, "viewed network graph", id, fmt.Sprintf("depth: %s", depthStr))
		depth := 1
		if d, err := strconv.Atoi(depthStr); err == nil && d > 0 && d <= 5 {
			depth = d
		}

		results, err := repo.GetPersonNetworkGraph(id, depth)
		if err != nil {
			c.JSON(500, gin.H{"error": err.Error()})
			return
		}
		if results == nil {
			c.JSON(404, gin.H{"error": "Person not found"})
			return
		}
		c.JSON(200, results)
	}
}

func GetEntityNetworkGraph(repo *repository.GraphRepository, dbRepo *repository.DBRepository) gin.HandlerFunc {
	return func(c *gin.Context) {
		id := c.Param("id")
		label := c.Query("label")
		depthStr := c.DefaultQuery("depth", "1")
		logrus.Infof("Investigator action: viewed entity network graph for %s (label: %s, depth: %s)", id, label, depthStr)
		logActivity(dbRepo, "viewed entity network graph", id, fmt.Sprintf("label: %s, depth: %s", label, depthStr))
		depth := 1
		if d, err := strconv.Atoi(depthStr); err == nil && d > 0 && d <= 5 {
			depth = d
		}

		results, err := repo.GetEntityNetworkGraph(id, label, depth)
		if err != nil {
			c.JSON(500, gin.H{"error": err.Error()})
			return
		}
		if results == nil {
			c.JSON(404, gin.H{"error": "Entity not found"})
			return
		}
		c.JSON(200, results)
	}
}

func GetDegreeAnalysis(repo *repository.GraphRepository, dbRepo *repository.DBRepository) gin.HandlerFunc {
	return func(c *gin.Context) {
		id := c.Param("person_id")
		depthStr := c.DefaultQuery("depth", "4")
		depth := 3
		if d, err := strconv.Atoi(depthStr); err == nil && d > 0 && d <= 5 {
			depth = d
		}

		results, err := repo.GetDegreeAnalysis(id, depth)
		if err != nil {
			c.JSON(500, gin.H{"error": err.Error()})
			return
		}
		if results == nil {
			c.JSON(404, gin.H{"error": "Person not found"})
			return
		}

		// Log the activity
		logActivity(dbRepo, "viewed degree analysis", id, fmt.Sprintf("Depth: %d", depth))

		c.JSON(200, results)
	}
}

func GetEntityTimeline(repo *repository.GraphRepository) gin.HandlerFunc {
	return func(c *gin.Context) {
		id := c.Param("person_id")
		limitStr := c.DefaultQuery("limit", "50")
		limit := 50
		if l, err := strconv.Atoi(limitStr); err == nil && l > 0 {
			limit = l
		}

		// Note: We'll need to modify GetEntityTimeline to accept limit parameter
		// For now, using existing method
		results, err := repo.GetEntityTimeline(id)
		if err != nil {
			c.JSON(500, gin.H{"error": err.Error()})
			return
		}

		if len(results) == 0 {
			// Check if person exists
			person, _ := repo.GetPersonByID(id)
			if len(person) == 0 {
				c.JSON(404, gin.H{"error": "Person not found"})
				return
			}
		}

		// Apply limit manually
		if len(results) > limit {
			results = results[:limit]
		}

		c.JSON(200, results)
	}
}

// =========================================================
// PHASE 2: PATTERN ANALYSIS HANDLERS
// =========================================================

func GetCommunicationPatterns(repo *repository.GraphRepository, dbRepo *repository.DBRepository) gin.HandlerFunc {
	return func(c *gin.Context) {
		id := c.Param("person_id")
		results, err := repo.GetCommunicationPatterns(id)
		if err != nil {
			c.JSON(500, gin.H{"error": err.Error()})
			return
		}

		// Log the activity
		logActivity(dbRepo, "analyzed communication patterns", id, fmt.Sprintf("Found %d patterns", len(results)))

		c.JSON(200, results)
	}
}

func GetLocationPatterns(repo *repository.GraphRepository, dbRepo *repository.DBRepository) gin.HandlerFunc {
	return func(c *gin.Context) {
		id := c.Param("person_id")
		results, err := repo.GetLocationPatterns(id)
		if err != nil {
			c.JSON(500, gin.H{"error": err.Error()})
			return
		}

		// Log the activity
		logActivity(dbRepo, "analyzed location patterns", id, fmt.Sprintf("Found %d location patterns", len(results)))

		c.JSON(200, results)
	}
}

func GetTemporalPatterns(repo *repository.GraphRepository) gin.HandlerFunc {
	return func(c *gin.Context) {
		id := c.Param("person_id")
		results, err := repo.GetTemporalPatterns(id)
		if err != nil {
			c.JSON(500, gin.H{"error": err.Error()})
			return
		}
		c.JSON(200, results)
	}
}

func GetAssociationPatterns(repo *repository.GraphRepository) gin.HandlerFunc {
	return func(c *gin.Context) {
		id := c.Param("person_id")
		results, err := repo.GetAssociationPatterns(id)
		if err != nil {
			c.JSON(500, gin.H{"error": err.Error()})
			return
		}
		c.JSON(200, results)
	}
}

func GetStalkingPatterns(repo *repository.GraphRepository, dbRepo *repository.DBRepository) gin.HandlerFunc {
	return func(c *gin.Context) {
		results, err := repo.GetStalkingPatterns()
		if err != nil {
			c.JSON(500, gin.H{"error": err.Error()})
			return
		}
		c.JSON(200, results)
	}
}

func GetCoConspirators(repo *repository.GraphRepository, dbRepo *repository.DBRepository) gin.HandlerFunc {
	return func(c *gin.Context) {
		results, err := repo.GetCoConspirators()
		if err != nil {
			c.JSON(500, gin.H{"error": err.Error()})
			return
		}
		c.JSON(200, results)
	}
}

func GetConnectedCells(repo *repository.GraphRepository, dbRepo *repository.DBRepository) gin.HandlerFunc {
	return func(c *gin.Context) {
		results, err := repo.GetConnectedCells()
		if err != nil {
			c.JSON(500, gin.H{"error": err.Error()})
			return
		}
		c.JSON(200, results)
	}
}

// =========================================================
// PHASE 3: RISK SCORING HANDLERS
// =========================================================

func GetRiskAssessment(repo *repository.GraphRepository, dbRepo *repository.DBRepository) gin.HandlerFunc {
	return func(c *gin.Context) {
		id := c.Param("person_id")

		// Get risk score
		riskScore, err := repo.CalculateRiskScore(id)
		if err != nil {
			c.JSON(500, gin.H{"error": err.Error()})
			return
		}

		// Get risk factors
		riskFactors, err := repo.GetRiskFactors(id)
		if err != nil {
			c.JSON(500, gin.H{"error": err.Error()})
			return
		}

		// Log the activity
		overallRisk := calculateOverallRisk(riskScore)
		scoreValue := 0.0
		if score, ok := riskScore["risk_score"].(float64); ok {
			scoreValue = score
		}
		logActivity(dbRepo, "performed risk assessment", id, fmt.Sprintf("Risk Score: %.2f, Level: %s", scoreValue, overallRisk))

		c.JSON(200, gin.H{
			"risk_score":         riskScore,
			"risk_factors":       riskFactors,
			"overall_risk_level": overallRisk,
		})
	}
}

func GetComparativeAnalysis(repo *repository.GraphRepository) gin.HandlerFunc {
	return func(c *gin.Context) {
		id := c.Param("person_id")
		results, err := repo.GetComparativeAnalysis(id)
		if err != nil {
			c.JSON(500, gin.H{"error": err.Error()})
			return
		}
		c.JSON(200, results)
	}
}

// =========================================================
// DASHBOARD HANDLERS
// =========================================================

func GetDashboardSummary(repo *repository.GraphRepository) gin.HandlerFunc {
	return func(c *gin.Context) {
		results, err := repo.GetDashboardSummary()
		if err != nil {
			c.JSON(500, gin.H{"error": err.Error()})
			return
		}
		c.JSON(200, results)
	}
}

func GetHighRiskTargets(repo *repository.GraphRepository) gin.HandlerFunc {
	return func(c *gin.Context) {
		limitStr := c.DefaultQuery("limit", "10")
		limit := 10
		if l, err := strconv.Atoi(limitStr); err == nil && l > 0 {
			limit = l
		}

		results, err := repo.GetHighRiskTargets(limit)
		if err != nil {
			c.JSON(500, gin.H{"error": err.Error()})
			return
		}
		c.JSON(200, results)
	}
}

func GetNetworkOverview(repo *repository.GraphRepository) gin.HandlerFunc {
	return func(c *gin.Context) {
		results, err := repo.GetNetworkOverview()
		if err != nil {
			c.JSON(500, gin.H{"error": err.Error()})
			return
		}
		c.JSON(200, results)
	}
}

func GetRecentInvestigations(repo *repository.GraphRepository) gin.HandlerFunc {
	return func(c *gin.Context) {
		limitStr := c.DefaultQuery("limit", "10")
		limit := 10
		if l, err := strconv.Atoi(limitStr); err == nil && l > 0 {
			limit = l
		}

		results, err := repo.GetRecentInvestigations(limit)
		if err != nil {
			c.JSON(500, gin.H{"error": err.Error()})
			return
		}
		c.JSON(200, results)
	}
}

func GetCentralityAnalysis(repo *repository.GraphRepository) gin.HandlerFunc {
	return func(c *gin.Context) {
		results, err := repo.GetCentralityAnalysis()
		if err != nil {
			c.JSON(500, gin.H{"error": err.Error()})
			return
		}
		c.JSON(200, results)
	}
}

func GetCentralityInsights(repo *repository.GraphRepository) gin.HandlerFunc {
	return func(c *gin.Context) {
		results, err := repo.GetCentralityInsights()
		if err != nil {
			c.JSON(500, gin.H{"error": err.Error()})
			return
		}
		c.JSON(200, results)
	}
}

func RefreshCentrality(repo *repository.GraphRepository) gin.HandlerFunc {
	return func(c *gin.Context) {
		// Run the calculation in the background to avoid HTTP timeouts
		go func() {
			logrus.Info("Starting background Centrality refresh...")
			err := repo.RefreshCentralityScores()
			if err != nil {
				logrus.Errorf("Background Centrality refresh failed: %v", err)
			} else {
				logrus.Info("Background Centrality refresh completed successfully")
			}
		}()

		c.JSON(202, gin.H{"message": "Centrality refresh started in background"})
	}
}

func GetClusteringCoefficient(repo *repository.GraphRepository) gin.HandlerFunc {
	return func(c *gin.Context) {
		results, err := repo.GetClusteringCoefficient()
		if err != nil {
			c.JSON(500, gin.H{"error": err.Error()})
			return
		}
		c.JSON(200, results)
	}
}

func RefreshClusteringCoefficient(repo *repository.GraphRepository) gin.HandlerFunc {
	return func(c *gin.Context) {
		// Run the calculation in the background to avoid HTTP timeouts
		go func() {
			logrus.Info("Starting background Clustering Coefficient refresh...")
			err := repo.RefreshClusteringCoefficient()
			if err != nil {
				logrus.Errorf("Background Clustering Coefficient refresh failed: %v", err)
			} else {
				logrus.Info("Background Clustering Coefficient refresh completed successfully")
			}
		}()

		c.JSON(202, gin.H{"message": "Clustering Coefficient refresh started in background"})
	}
}

// Helper function
func calculateOverallRisk(riskScore map[string]interface{}) string {
	val, ok := riskScore["overall"]
	if !ok {
		return "unknown"
	}

	var overall float64
	switch v := val.(type) {
	case float64:
		overall = v
	case float32:
		overall = float64(v)
	case int:
		overall = float64(v)
	case int64:
		overall = float64(v)
	default:
		return "unknown"
	}

	if overall >= 0.8 {
		return "critical"
	} else if overall >= 0.6 {
		return "high"
	} else if overall >= 0.4 {
		return "medium"
	} else if overall >= 0.2 {
		return "low"
	} else {
		return "minimal"
	}
}

// GetShortestPath handler
func GetShortestPath(repo *repository.GraphRepository, dbRepo *repository.DBRepository) gin.HandlerFunc {
	return func(c *gin.Context) {
		sourceID := c.Param("person_id")
		targetID := c.Param("target_id")

		logrus.Infof("Get Shortest Path: sourceId=%v, targetId=%v", sourceID, targetID)

		// Default max depth to 4 if not provided
		depthStr := c.DefaultQuery("depth", "4")
		depth, _ := strconv.Atoi(depthStr)

		logrus.Infof("Get Shortest Path: depth=%v", depth)

		results, err := repo.GetShortestPath(sourceID, targetID, depth)
		if err != nil {
			c.JSON(500, gin.H{"error": err.Error()})
			return
		}

		if len(results) == 0 {
			c.JSON(404, gin.H{"message": "No path found within the specified depth"})
			return
		}

		// Log the activity
		logActivity(dbRepo, "analyzed shortest path", sourceID, fmt.Sprintf("To person %s, found path with %d hops", targetID, len(results)-1))

		c.JSON(200, results)
	}
}

// HealthCheck handler
func HealthCheck(repo *repository.GraphRepository) gin.HandlerFunc {
	return func(c *gin.Context) {
		c.JSON(200, gin.H{
			"status":  "UP",
			"time":    time.Now().Format(time.RFC3339),
			"version": viper.GetString("API_VERSION"),
		})
	}
}

// GetActivityLogs reads the investigator activities from DB
func GetActivityLogs(dbRepo *repository.DBRepository) gin.HandlerFunc {
	return func(c *gin.Context) {
		if dbRepo == nil {
			c.JSON(500, gin.H{"error": "DB repository not initialized"})
			return
		}

		page := 1
		limit := 100

		if p, err := strconv.Atoi(c.Query("page")); err == nil && p > 0 {
			page = p
		}

		if l, err := strconv.Atoi(c.Query("limit")); err == nil && l > 0 {
			limit = l
		}

		offset := (page - 1) * limit

		results, err := dbRepo.GetActivityLogs(limit, offset)
		if err != nil {
			c.JSON(500, gin.H{"error": "Failed to fetch activities from DB: " + err.Error()})
			return
		}

		c.JSON(200, results)
	}
}

// SetPersonProperty toggles a boolean property for a person
func SetPersonProperty(repo *repository.GraphRepository, dbRepo *repository.DBRepository) gin.HandlerFunc {
	return func(c *gin.Context) {
		id := c.Param("person_id")
		property := c.Query("property") // e.g., "is_suspect"
		valueStr := c.Query("value")    // "true" or "false"

		logrus.Infof("Investigator action: set property %s to %s for person %s", property, valueStr, id)

		if property == "" {
			c.JSON(400, gin.H{"error": "Property name is required"})
			return
		}

		value := valueStr == "true"
		err := repo.UpdatePersonProperty(id, property, value)
		if err != nil {
			c.JSON(500, gin.H{"error": err.Error()})
			return
		}

		// Log the successful action to DB
		logActivity(dbRepo, "updated property", id, fmt.Sprintf("Set %s to %v", property, value))

		c.JSON(200, gin.H{"message": fmt.Sprintf("Property %s updated to %v", property, value)})
	}
}

// Node Configuration Handlers
func GetNodeConfigs(dbRepo *repository.DBRepository) gin.HandlerFunc {
	return func(c *gin.Context) {
		configs, err := dbRepo.GetNodeConfigs()
		if err != nil {
			c.JSON(500, gin.H{"error": "Failed to fetch node configs: " + err.Error()})
			return
		}
		c.JSON(200, configs)
	}
}

func SaveNodeConfigs(dbRepo *repository.DBRepository) gin.HandlerFunc {
	return func(c *gin.Context) {
		var configs []models.NodeConfig
		if err := c.ShouldBindJSON(&configs); err != nil {
			c.JSON(400, gin.H{"error": "Invalid request body: " + err.Error()})
			return
		}

		if err := dbRepo.SaveNodeConfigs(configs); err != nil {
			c.JSON(500, gin.H{"error": "Failed to save node configs: " + err.Error()})
			return
		}

		// Log the activity
		nodeTypes := make([]string, len(configs))
		for i, config := range configs {
			nodeTypes[i] = config.NodeType
		}
		logActivity(dbRepo, "updated settings", "system", fmt.Sprintf("Saved %d node configurations: %v", len(configs), nodeTypes))

		c.JSON(200, gin.H{"message": "Node configurations saved successfully", "count": len(configs)})
	}
}
func GetTopVisitedPlaces(repo *repository.GraphRepository) gin.HandlerFunc {
	return func(c *gin.Context) {
		limitStr := c.DefaultQuery("limit", "10")
		limit, _ := strconv.Atoi(limitStr)

		results, err := repo.GetTopVisitedPlaces(limit)
		if err != nil {
			c.JSON(500, gin.H{"error": err.Error()})
			return
		}
		c.JSON(200, results)
	}
}

func GetTopInfluencers(repo *repository.GraphRepository) gin.HandlerFunc {
	return func(c *gin.Context) {
		limitStr := c.DefaultQuery("limit", "10")
		limit, _ := strconv.Atoi(limitStr)

		results, err := repo.GetTopInfluencers(limit)
		if err != nil {
			c.JSON(500, gin.H{"error": err.Error()})
			return
		}
		c.JSON(200, results)
	}
}
