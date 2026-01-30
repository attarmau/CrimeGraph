# Step 1: split excel into csv
python split_excel_into_csv.py

# file structure
.
├── docker-compose.yml
└── init_db/
    ├── init.sql  <-- The script above
    ├── LA Test data for CDR.xlsx - Project.csv
    ├── LA Test data for CDR.xlsx - Mission.csv
    └── ... (all 27 CSV files)


# Powerup Postgres, elasticsearch, janusgraph 
docker network create la.backend
docker compose up --build

# Powerup all profiles
docker compose --profile "*" up

# test

## elasticsearch
curl -X GET "http://localhost:9200/_cat/health?v"

## janusgraph
### Run the Gremlin Console image and connect to the JanusGraph server
docker run --rm -it --network host janusgraph/janusgraph:latest /opt/janusgraph/bin/gremlin.sh

### Gremlin console
> :remote connect tinkerpop.server conf/remote.yaml
> :remote console
> graph.features()
> :quit

# reimport data from postgres to janus
python etl_to_janusgraph.py

# actvate janus api environment
cd .venv/janus/scripts
activate.bat

or

source /env/janus/bin/activate

# install dependencies
cd ./janus_api
uv pip install -r requirements.txt

# run janus api
cd .janus/scripts
python api_server.py

# run test_janus
uv run test_janus.py

# lint janus api
ruff check .

# check cassandra
docker exec -it cassandra nodetool status
Datacenter: datacenter1
=======================
Status=Up/Down
|/ State=Normal/Leaving/Joining/Moving
--  Address     Load       Tokens       Owns (effective)  Host ID                               Rack
UN  172.20.0.3  722.78 KiB  256          100.0%            45301046-a141-44e9-bd6e-c35b3cf0c623  rack

# microservices
Janus_API: 8055
Data_API: 8054
Investigation_API: 8056
JanusGraph:8182
Elasticsearch: 9200
Postgres: 15432


# terminate existing node process
taskkill /F /IM node.exe