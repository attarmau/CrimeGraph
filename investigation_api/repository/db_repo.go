package repository

import (
	"fmt"
	"investigation-api/models"
	"log"

	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

type DBRepository struct {
	DB *gorm.DB
}

func NewDBRepository(host, port, user, password, dbname string) (*DBRepository, error) {
	dsn := fmt.Sprintf("host=%s user=%s password=%s dbname=%s port=%s sslmode=disable TimeZone=Asia/Shanghai",
		host, user, password, dbname, port)

	db, err := gorm.Open(postgres.Open(dsn), &gorm.Config{})
	if err != nil {
		return nil, err
	}

	// Auto Migration
	err = db.AutoMigrate(&models.ActivityLog{}, &models.NodeConfig{})
	if err != nil {
		log.Printf("Failed to migrate tables: %v", err)
	}

	return &DBRepository{DB: db}, nil
}

func (r *DBRepository) CreateActivityLog(log *models.ActivityLog) error {
	return r.DB.Create(log).Error
}

func (r *DBRepository) GetActivityLogs(limit, offset int) ([]models.ActivityLog, error) {
	var logs []models.ActivityLog
	err := r.DB.Order("timestamp desc").Limit(limit).Offset(offset).Find(&logs).Error
	return logs, err
}

// Node Config Methods
func (r *DBRepository) GetNodeConfigs() ([]models.NodeConfig, error) {
	var configs []models.NodeConfig
	err := r.DB.Find(&configs).Error
	return configs, err
}

func (r *DBRepository) SaveNodeConfig(config *models.NodeConfig) error {
	// Upsert: Update if exists, create if not
	return r.DB.Where("node_type = ?", config.NodeType).Assign(config).FirstOrCreate(config).Error
}

func (r *DBRepository) SaveNodeConfigs(configs []models.NodeConfig) error {
	// Bulk upsert
	for _, config := range configs {
		if err := r.SaveNodeConfig(&config); err != nil {
			return err
		}
	}
	return nil
}
