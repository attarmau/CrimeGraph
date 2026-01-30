#!/bin/bash
# load_data.sh (Final Version - Cleaned)

set -e

until pg_isready -U "$POSTGRES_USER" -d "$POSTGRES_DB"; do
  echo "Waiting for PostgreSQL to start..."
  sleep 1
done

echo "Starting data loading using the psql client (\copy)..."

psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" <<- EOF
    
    SET session_replication_role = replica;

    \echo 'Loading Dyn List...'
    \COPY "Dyn List" FROM '/docker-entrypoint-initdb.d/LA_Test_data_for_CDR_Dyn_List.csv' WITH (FORMAT CSV, HEADER TRUE, DELIMITER ',');

    \echo 'Loading Telco...'
    \COPY "Telco" FROM '/docker-entrypoint-initdb.d/LA_Test_data_for_CDR_Telco.csv' WITH (FORMAT CSV, HEADER TRUE, DELIMITER ',');

    \echo 'Loading MSISDN...'
    \COPY "MSISDN" FROM '/docker-entrypoint-initdb.d/LA_Test_data_for_CDR_MSISDN.csv' WITH (FORMAT CSV, HEADER TRUE, DELIMITER ',');

    \echo 'Loading IMSI...'
    \COPY "IMSI" FROM '/docker-entrypoint-initdb.d/LA_Test_data_for_CDR_IMSI.csv' WITH (FORMAT CSV, HEADER TRUE, DELIMITER ',');

    \echo 'Loading IMEI...'
    \COPY "IMEI" FROM '/docker-entrypoint-initdb.d/LA_Test_data_for_CDR_IMEI.csv' WITH (FORMAT CSV, HEADER TRUE, DELIMITER ',');

    \echo 'Loading Person...'
    \COPY "Person" FROM '/docker-entrypoint-initdb.d/LA_Test_data_for_CDR_Person.csv' WITH (FORMAT CSV, HEADER TRUE, DELIMITER ',');

    \echo 'Loading Project...'
    \COPY "Project" FROM '/docker-entrypoint-initdb.d/LA_Test_data_for_CDR_Project.csv' WITH (FORMAT CSV, HEADER TRUE, DELIMITER ',');

    \echo 'Loading Mission...'
    \COPY "Mission" FROM '/docker-entrypoint-initdb.d/LA_Test_data_for_CDR_Mission.csv' WITH (FORMAT CSV, HEADER TRUE, DELIMITER ',');

    \echo 'Loading Project-POI...'
    \COPY "Project-POI" FROM '/docker-entrypoint-initdb.d/LA_Test_data_for_CDR_Project_POI.csv' WITH (FORMAT CSV, HEADER TRUE, DELIMITER ',');

    \echo 'Loading Mission-POI...'
    \COPY "Mission-POI" FROM '/docker-entrypoint-initdb.d/LA_Test_data_for_CDR_Mission_POI.csv' WITH (FORMAT CSV, HEADER TRUE, DELIMITER ',');

    \echo 'Loading Relationship_Pair...'
    \COPY "Relationship_Pair" FROM '/docker-entrypoint-initdb.d/LA_Test_data_for_CDR_Relationship_Pair.csv' WITH (FORMAT CSV, HEADER TRUE, DELIMITER ',');

    \echo 'Loading Person-Relationship...'
    \COPY "Person-Relationship" FROM '/docker-entrypoint-initdb.d/LA_Test_data_for_CDR_Person_Relationship.csv' WITH (FORMAT CSV, HEADER TRUE, DELIMITER ',');

    \echo 'Loading Building...'
    \COPY "Building" FROM '/docker-entrypoint-initdb.d/LA_Test_data_for_CDR_Building.csv' WITH (FORMAT CSV, HEADER TRUE, DELIMITER ',');

    \echo 'Loading Place...'
    \COPY "Place" FROM '/docker-entrypoint-initdb.d/LA_Test_data_for_CDR_Place.csv' WITH (FORMAT CSV, HEADER TRUE, DELIMITER ',');

    \echo 'Loading Person-Place...'
    \COPY "Person-Place" FROM '/docker-entrypoint-initdb.d/LA_Test_data_for_CDR_Person_Place.csv' WITH (FORMAT CSV, HEADER TRUE, DELIMITER ',');

    \echo 'Loading Carpark...'
    \COPY "Carpark" FROM '/docker-entrypoint-initdb.d/LA_Test_data_for_CDR_Carpark.csv' WITH (FORMAT CSV, HEADER TRUE, DELIMITER ',');

    \echo 'Loading Vehicle...'
    \COPY "Vehicle" FROM '/docker-entrypoint-initdb.d/LA_Test_data_for_CDR_Vehicle.csv' WITH (FORMAT CSV, HEADER TRUE, DELIMITER ',');

    \echo 'Loading Person-Vehicle...'
    \COPY "Person-Vehicle" FROM '/docker-entrypoint-initdb.d/LA_Test_data_for_CDR_Person_Vehicle.csv' WITH (FORMAT CSV, HEADER TRUE, DELIMITER ',');

    \echo 'Loading Carpark-Vehicle...'
    \COPY "Carpark-Vehicle" FROM '/docker-entrypoint-initdb.d/LA_Test_data_for_CDR_Carpark_Vehicle.csv' WITH (FORMAT CSV, HEADER TRUE, DELIMITER ',');

    \echo 'Loading BTS...'
    \COPY "BTS" FROM '/docker-entrypoint-initdb.d/LA_Test_data_for_CDR_BTS.csv' WITH (FORMAT CSV, HEADER TRUE, DELIMITER ',');

    \echo 'Loading Person-MSISDN...'
    \COPY "Person-MSISDN" FROM '/docker-entrypoint-initdb.d/LA_Test_data_for_CDR_Person_MSISDN.csv' WITH (FORMAT CSV, HEADER TRUE, DELIMITER ',');

    \echo 'Loading Person-IMEI...'
    \COPY "Person-IMEI" FROM '/docker-entrypoint-initdb.d/LA_Test_data_for_CDR_Person_IMEI.csv' WITH (FORMAT CSV, HEADER TRUE, DELIMITER ',');

    \echo 'Loading Person-IMSI...'
    \COPY "Person-IMSI" FROM '/docker-entrypoint-initdb.d/LA_Test_data_for_CDR_Person_IMSI.csv' WITH (FORMAT CSV, HEADER TRUE, DELIMITER ',');

    \echo 'Loading MSISDN-IMSI...'
    \COPY "MSISDN-IMSI" FROM '/docker-entrypoint-initdb.d/LA_Test_data_for_CDR_MSISDN_IMSI.csv' WITH (FORMAT CSV, HEADER TRUE, DELIMITER ',');

    \echo 'Loading MSISDN-IMEI...'
    \COPY "MSISDN-IMEI" FROM '/docker-entrypoint-initdb.d/LA_Test_data_for_CDR_MSISDN_IMEI.csv' WITH (FORMAT CSV, HEADER TRUE, DELIMITER ',');

    \echo 'Loading IMSI-IMEI...'
    \COPY "IMSI-IMEI" FROM '/docker-entrypoint-initdb.d/LA_Test_data_for_CDR_IMSI_IMEI.csv' WITH (FORMAT CSV, HEADER TRUE, DELIMITER ',');

    \echo 'Loading Calling-Called...'
    \COPY "Calling-Called" FROM '/docker-entrypoint-initdb.d/LA_Test_data_for_CDR_Calling_Called.csv' WITH (FORMAT CSV, HEADER TRUE, DELIMITER ',');

    SET session_replication_role = default;

    \echo 'Data loading complete.'
EOF