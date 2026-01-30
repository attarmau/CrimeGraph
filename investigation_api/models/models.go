package models

import "time"

type Person struct {
	ID        string `json:"pg_id"`
	Name      string `json:"name"`
	Telephone string `json:"telephone"`
}

type Connection struct {
	TargetLabel      string                 `json:"target_label"`
	RelationshipType string                 `json:"relationship_type"`
	TargetName       string                 `json:"target_name"`
	Metadata         map[string]interface{} `json:"metadata"`
	TargetPgID       string                 `json:"target_pg_id"`
}

type ParkingRecord struct {
	Registration string `json:"registration"`
	Entry        string `json:"entry"`
	Exit         string `json:"exit"`
	Location     string `json:"location"`
	Address      string `json:"address"`
}

// Investigation Phase Models
type DegreeAnalysis struct {
	FirstDegree  int `json:"first_degree"`
	SecondDegree int `json:"second_degree"`
	ThirdDegree  int `json:"third_degree"`
	TotalNodes   int `json:"total_nodes"`
	TotalEdges   int `json:"total_edges"`
}

type NetworkNode struct {
	ID    string                 `json:"id"`
	Label string                 `json:"label"`
	Data  map[string]interface{} `json:"data"`
}

type NetworkEdge struct {
	Source string                 `json:"source"`
	Target string                 `json:"target"`
	Label  string                 `json:"label"`
	Data   map[string]interface{} `json:"data"`
}

type NetworkGraph struct {
	Nodes []NetworkNode `json:"nodes"`
	Edges []NetworkEdge `json:"edges"`
}

type Contact struct {
	ID           string `json:"id"`
	Name         string `json:"name"`
	CallCount    int    `json:"call_count"`
	LastContact  string `json:"last_contact"`
	Relationship string `json:"relationship"`
}

type LocationVisit struct {
	PlaceID    string  `json:"place_id"`
	PlaceName  string  `json:"place_name"`
	VisitCount int     `json:"visit_count"`
	Frequency  float64 `json:"frequency"`
	LastVisit  string  `json:"last_visit"`
}

type TemporalPattern struct {
	PeakHours    []int            `json:"peak_hours"`
	DayPattern   map[string]int   `json:"day_pattern"`
	MonthlyTrend []map[string]int `json:"monthly_trend"`
	AverageCalls float64          `json:"average_calls"`
}

type RiskScore struct {
	Overall     float64            `json:"overall"`
	Network     float64            `json:"network"`
	Behavioral  float64            `json:"behavioral"`
	Association float64            `json:"association"`
	Temporal    float64            `json:"temporal"`
	Location    float64            `json:"location"`
	Breakdown   map[string]float64 `json:"breakdown"`
}

type RiskFactor struct {
	Type        string  `json:"type"`
	Description string  `json:"description"`
	Score       float64 `json:"score"`
	Severity    string  `json:"severity"` // "low", "medium", "high", "critical"
}

type Alert struct {
	ID          string    `json:"id"`
	Type        string    `json:"type"`
	Severity    string    `json:"severity"`
	Title       string    `json:"title"`
	Description string    `json:"description"`
	TargetID    string    `json:"target_id"`
	TargetName  string    `json:"target_name"`
	Timestamp   time.Time `json:"timestamp"`
	Status      string    `json:"status"`
}

type DashboardSummary struct {
	TotalPersons    int     `json:"total_persons"`
	ActiveTargets   int     `json:"active_targets"`
	HighRiskTargets int     `json:"high_risk_targets"`
	RecentAlerts    int     `json:"recent_alerts"`
	AvgRiskScore    float64 `json:"avg_risk_score"`
	NetworkGrowth   float64 `json:"network_growth"`
}

type InvestigationProgress struct {
	PersonID        string `json:"person_id"`
	Name            string `json:"name"`
	Phase1Completed bool   `json:"phase1_completed"`
	Phase2Completed bool   `json:"phase2_completed"`
	Phase3Completed bool   `json:"phase3_completed"`
	LastUpdated     string `json:"last_updated"`
	RiskLevel       string `json:"risk_level"`
}
type ActivityLog struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	Timestamp time.Time `gorm:"autoCreateTime" json:"timestamp"`
	Action    string    `json:"action"`
	PersonID  string    `json:"person_id"`
	Details   string    `json:"details"`
}
