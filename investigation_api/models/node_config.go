package models

import "time"

type NodeConfig struct {
	ID        uint      `json:"id" gorm:"primaryKey"`
	NodeType  string    `json:"node_type" gorm:"uniqueIndex;not null"`
	Label     string    `json:"label"`
	Color     string    `json:"color"`
	Shape     string    `json:"shape"`
	Size      int       `json:"size"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}
