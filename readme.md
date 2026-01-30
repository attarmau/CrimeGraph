# CrimeGraph - Link Analysis

A graph-based crime investigation platform using JanusGraph for relationship analysis and pattern detection.

## Quick Start

### 1. Prepare Data
Convert Excel test data to CSV format:
```bash
python etl/split_excel_into_csv.py
```

### 2. Start Services
Create the backend network and start all services:
```bash
docker network create la.backend
docker compose up --build

# Or start all profiles
docker compose --profile "*" up
```

### 3. Load Data into Graph
Import data from PostgreSQL to JanusGraph:
```bash
python etl/etl_to_janusgraph.py
```

## Project Structure
```
.
├── docker-compose.yml          # Service orchestration
├── init_db/                    # Database initialization & test data
│   ├── create_tables.sql
│   └── LA_Test_data_*.csv      # 27 test datasets
├── etl/                        # Data processing
│   ├── etl_to_janusgraph.py
│   ├── split_excel_into_csv.py
│   └── requirements.txt
├── investigation_api/          # Go API service
├── la-ui/                      # Frontend (React/Node)
└── link_queries/               # SQL queries for analysis
```

## Services & Ports

| Service | Port |
|---------|------|
| Investigation API | 8056 |
| Data API | 8054 |
| Janus API | 8055 |
| JanusGraph | 8182 |
| Elasticsearch | 9200 |
| PostgreSQL | 15432 |

## Common Tasks

### Health Checks
**Elasticsearch:**
```bash
curl -X GET "http://localhost:9200/_cat/health?v"
```

**Cassandra:**
```bash
docker exec -it cassandra nodetool status
```

**JanusGraph (Gremlin Console):**
```bash
docker run --rm -it --network host janusgraph/janusgraph:latest /opt/janusgraph/bin/gremlin.sh
```

Then in console:
```
:remote connect tinkerpop.server conf/remote.yaml
:remote console
graph.features()
:quit
```

### API Development

**Activate environment:**
```bash
source /env/janus/bin/activate
```

**Install dependencies:**
```bash
cd ./investigation_api
uv pip install -r requirements.txt
```

**Run API:**
```bash
python api_server.py
```

**Run tests:**
```bash
uv run test_janus.py
```

**Lint:**
```bash
ruff check .
```

### Stop Node.js Process (Windows)
```bash
taskkill /F /IM node.exe
```