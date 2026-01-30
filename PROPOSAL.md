# Proposal: Link Analysis Investigation Dashboard

## 1. Executive Summary
This proposal outlines the design and implementation of a next-generation **Link Analysis Investigation Dashboard**. Leveraging the existing JanusGraph database and Go-based Investigation API, the dashboard will provide investigators with a powerful, visually immersive tool to identify high-risk targets, uncover hidden relationships, and analyze complex communication and temporal patterns with high-fidelity entity data.

## 2. Technical Architecture
The application will follow a modern microservices-inspired architecture:
- **Frontend**: Next.js (React) with TailwindCSS v4 for styling and D3.js for interactive graph visualizations.
- **Backend API**: Existing Golang Investigation API (Gin framework), providing high-performance access to JanusGraph.
- **Data Layer**: JanusGraph backed by Cassandra (storage) and Elasticsearch (indexing/search).

## 3. Core Dashboard Features

### 3.1. Intelligence Overview (Main Dashboard)
The primary interface for global situational awareness:
- **Summary Metrics**: Real-time counters for total persons, active relationships, and average network connectivity.
- **High-Risk Targets**: A curated list of entities with the highest risk scores, prioritized by **Centrality metrics** (Total, Social, Communication, Activity).
- **Network Topology**: Distribution charts for **Clustering Coefficients** to identify dense criminal cells and "bridge" entities.
- **Global Search**: Multi-modal search across Name, Telephone, ID Number, Passport, and Device Identifiers (IMSI/IMEI).

### 3.2. Investigation Page (360° View)
The primary workspace for deep-dive analysis into specific entities:
- **Interactive Network Graph (D3.js)**:
  - **Dynamic Centering**: Instant recalibration of the graph with the selected entity as the pivot.
  - **Expandable Degrees**: Toggle between 1st, 2nd, and 3rd-degree connections.
  - **Visual encoding**: Node size based on **Total Centrality**; Edge thickness based on link significance.
- **Enhanced Entity Profiling**:
  - **Identity Details**: Gender, Nationality, Race, National ID, and Passport Number.
  - **Device Intelligence**: Linkage to specific IMSI and IMEI identifiers used by the target.
- **Vehicle & Mobility Tracker**:
  - **Parking History**: A chronological log of vehicle movements, linking `Vehicle Registration` -> `Carpark Name` -> `Building Details` (Block, Road, Postal Code).
  - **Location Semantics**: Detection of visits to specific building types (e.g., "Multi Storey Car Parks" or "Commercial Zones").
- **Pattern Analysis Panels**:
    - **Communication**: Call frequency charts, top contacts, and peak hour distribution.
    - **Temporal Timeline**: A consolidated view of visits, calls, and parking events sorted by timestamp.
    - **Risk Scoring**: Forensic breakdown of Network, Behavioral, Association, Temporal, and Location risk factors.

### 3.3. Advanced Tools
- **Shortest Path Finder**: Visually trace the hidden links between two entities via shared assets, projects, or common associates.
- **Graph Maintenance**: On-demand triggered background jobs to refresh Centrality and Clustering Coefficient metrics.
- **Health & Liveness**: Dedicated system monitoring for the API and JanusGraph connection status.

## 4. Design & Aesthetics
To ensure a premium, mission-critical feel:
- **Obsidian Theme**: A deep, high-contrast dark mode with glassmorphism effects.
- **Visual Cues**: 
    - **Amber/Red Pulses**: High-risk targets (>0.8 score).
    - **Color Coding**: Blue (Persons), Yellow (Vehicles), Emerald (Places/Buildings).
- **Interactive Depth**: Smooth transitions and micro-animations using Framer Motion.

## 5. Implementation Roadmap

### Phase 1: Foundation & Discovery (Completed)
- Next.js 15 project initialization with Tailwind v4.
- API Client with mock-fallback for development stability.
- Core Identity search and 360° Person Overview.

### Phase 2: Interactive Visualization (In Progress)
- Integration of D3.js Network Graph with node-pivot functionality.
- Implementation of the **Vehicle & Parking History** forensic log.
- High-Risk list populated by actual Centrality weights.

### Phase 3: Pattern Intelligence (Next)
- Temporal analysis charts for communication peaks.
- Advanced Risk factor visualization.
- Shortest Path discovery tool.

---
**Prepared by:** Antigravity AI
**Date:** December 28, 2025
