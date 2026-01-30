-- create_tables.sql

-- Disable Foreign Key checks temporarily to allow arbitrary load order
SET session_replication_role = replica;

-- ===================================
-- DROP EXISTING TABLES (for clean setup)
-- ===================================

DROP TABLE IF EXISTS "Calling-Called" CASCADE;
DROP TABLE IF EXISTS "IMSI-IMEI" CASCADE;
DROP TABLE IF EXISTS "MSISDN-IMEI" CASCADE;
DROP TABLE IF EXISTS "MSISDN-IMSI" CASCADE;
DROP TABLE IF EXISTS "Person-IMSI" CASCADE;
DROP TABLE IF EXISTS "Person-IMEI" CASCADE;
DROP TABLE IF EXISTS "Person-MSISDN" CASCADE;
DROP TABLE IF EXISTS "BTS" CASCADE;
DROP TABLE IF EXISTS "Carpark-Vehicle" CASCADE;
DROP TABLE IF EXISTS "Person-Vehicle" CASCADE;
DROP TABLE IF EXISTS "Vehicle" CASCADE;
DROP TABLE IF EXISTS "Carpark" CASCADE;
DROP TABLE IF EXISTS "Person-Place" CASCADE;
DROP TABLE IF EXISTS "Place" CASCADE;
DROP TABLE IF EXISTS "Building" CASCADE;
DROP TABLE IF EXISTS "Person-Relationship" CASCADE;
DROP TABLE IF EXISTS "Relationship_Pair" CASCADE;
DROP TABLE IF EXISTS "Mission-POI" CASCADE;
DROP TABLE IF EXISTS "Project-POI" CASCADE;
DROP TABLE IF EXISTS "Mission" CASCADE;
DROP TABLE IF EXISTS "Project" CASCADE;
DROP TABLE IF EXISTS "Person" CASCADE;
DROP TABLE IF EXISTS "IMEI" CASCADE;
DROP TABLE IF EXISTS "IMSI" CASCADE;
DROP TABLE IF EXISTS "MSISDN" CASCADE;
DROP TABLE IF EXISTS "Telco" CASCADE;
DROP TABLE IF EXISTS "Dyn List" CASCADE;


-- ===================================
-- CREATE TABLES
-- ===================================

-- Dynamic List Table
CREATE TABLE "Dyn List" (
    "ID" INT PRIMARY KEY,
    "Type" VARCHAR(255),
    "Parent_ID" INT,
    "Value" VARCHAR(255)
);

-- Telco Table
CREATE TABLE "Telco" (
    "ID" INT PRIMARY KEY,
    "Name" VARCHAR(255),
    "Country" VARCHAR(255),
    "Type" INT
);

-- MSISDN Table
CREATE TABLE "MSISDN" (
    "ID" INT PRIMARY KEY,
    "MSISDN" VARCHAR(20) UNIQUE NOT NULL,
    "Sub_Country" VARCHAR(255)
);

-- IMSI Table
CREATE TABLE "IMSI" (
    "ID" INT PRIMARY KEY,
    "IMSI" VARCHAR(20) UNIQUE NOT NULL,
    "Telco_ID" INT REFERENCES "Telco"("ID")
);

-- IMEI Table
CREATE TABLE "IMEI" (
    "ID" INT PRIMARY KEY,
    "IMEI" VARCHAR(20) UNIQUE NOT NULL,
    "Type" INT
);

-- Person Table
CREATE TABLE "Person" (
    "ID" INT PRIMARY KEY,
    "Name" VARCHAR(255),
    "Alias" VARCHAR(255),
    "ID No" VARCHAR(20) UNIQUE,
    "Passport Number" VARCHAR(20),
    "Gender" VARCHAR(10),
    "Race" VARCHAR(50),
    "Nationality" VARCHAR(50),
    "Date of Birth" DATE,
    "Description" TEXT,
    "Involvement" TEXT,
    "Other_Info" TEXT,
    "Telephone" VARCHAR(20),
    "IMEI" VARCHAR(20),
    "IMSI" VARCHAR(20)
);

-- Project Table
CREATE TABLE "Project" (
    "ID" INT PRIMARY KEY,
    "Name" VARCHAR(255),
    "Status" VARCHAR(50),
    "Start_Date" DATE,
    "End_Date" DATE,
    "Brief_Details" TEXT
);

-- Mission Table
CREATE TABLE "Mission" (
    "ID" INT PRIMARY KEY,
    "Project_ID" INT REFERENCES "Project"("ID"),
    "Name" VARCHAR(255),
    "Status" VARCHAR(50),
    "Job_Number" VARCHAR(50),
    "Start_Date" DATE,
    "End_Date" DATE,
    "Description" TEXT
);

-- Project-POI Table (linking Project to Person)
CREATE TABLE "Project-POI" (
    "ID" INT PRIMARY KEY,
    "Project_ID" INT REFERENCES "Project"("ID"),
    "Persion_ID" INT REFERENCES "Person"("ID")
);

-- Mission-POI Table (linking Mission to Project-POI, and indirectly to Person)
CREATE TABLE "Mission-POI" (
    "ID" INT PRIMARY KEY,
    "Mission_ID" INT REFERENCES "Mission"("ID"),
    "Project_POI_ID" INT REFERENCES "Project-POI"("ID")
);

-- Relationship_Pair Table
CREATE TABLE "Relationship_Pair" (
    "ID" INT PRIMARY KEY,
    "Direct_Relationship" INT,
    "Inverse_Relationship" INT,
    "Remarks" VARCHAR(255)
);

-- Person-Relationship Table
CREATE TABLE "Person-Relationship" (
    "ID" INT PRIMARY KEY,
    "Relationship_Pair_ID" INT REFERENCES "Relationship_Pair"("ID"),
    "From_Person_ID" INT REFERENCES "Person"("ID"),
    "To_Person_ID" INT REFERENCES "Person"("ID"),
    "Start_Date" DATE,
    "End_Date" DATE,
    "Remarks" VARCHAR(255)
);

-- Building Table
CREATE TABLE "Building" (
    "ID" INT PRIMARY KEY,
    "Unique_ID" VARCHAR(255),
    "Building_Name" VARCHAR(255),
    "Unabbreviated_Building_Name" VARCHAR(255),
    "Building_Name_Alias" VARCHAR(255),
    "Road_Name" VARCHAR(255),
    "Unabbreviated_Road_Name" VARCHAR(255),
    "Block" VARCHAR(50),
    "Postal_Code" VARCHAR(10),
    "Geometry" TEXT,
    "Building_Type" VARCHAR(255)
);

-- Place Table
CREATE TABLE "Place" (
    "ID" INT PRIMARY KEY,
    "Building_ID" INT REFERENCES "Building"("ID"),
    "Level" INT,
    "Unit_Number" VARCHAR(50),
    "Remarks" VARCHAR(255)
);

-- Person-Place Table
CREATE TABLE "Person-Place" (
    "ID" INT PRIMARY KEY,
    "Person_ID" INT REFERENCES "Person"("ID"),
    "Place_ID" INT REFERENCES "Place"("ID"),
    "Type" INT,
    "Description" TEXT,
    "Start_Date" DATE,
    "End_Date" DATE
);

-- Carpark Table
CREATE TABLE "Carpark" (
    "ID" INT PRIMARY KEY,
    "Name" VARCHAR(255),
    "Carpark_Address" INT REFERENCES "Building"("ID")
);

-- Vehicle Table
CREATE TABLE "Vehicle" (
    "ID" INT PRIMARY KEY,
    "Registration_Number" VARCHAR(50) UNIQUE NOT NULL,
    "UI_OBU_Number" VARCHAR(50),
    "Model" INT,
    "Colour" VARCHAR(50),
    "Year_Made" INT,
    "Company" VARCHAR(255),
    "Carpark_Label" TEXT,
    "Cash_Card" TEXT
);

-- Person-Vehicle Table
CREATE TABLE "Person-Vehicle" (
    "ID" INT PRIMARY KEY,
    "Person ID" INT REFERENCES "Person"("ID"),
    "Vehicle ID" INT REFERENCES "Vehicle"("ID"),
    "Type" INT,
    "Start_Date" DATE,
    "End_Date" DATE
);

-- Carpark-Vehicle Table
CREATE TABLE "Carpark-Vehicle" (
    "ID" INT PRIMARY KEY,
    "Vehicle_ID" INT REFERENCES "Vehicle"("ID"),
    "Carpark_ID" INT REFERENCES "Carpark"("ID"),
    "Entry_DateTime" TIMESTAMP,
    "Exit_DateTime" TIMESTAMP
);

-- BTS Table (Base Transceiver Station)
CREATE TABLE "BTS" (
    "ID" INT PRIMARY KEY,
    "Service_Provider" INT,
    "Cell_ID" VARCHAR(50),
    "Azimuth" VARCHAR(50),
    "Address" VARCHAR(255),
    "Building_ID" INT REFERENCES "Building"("ID"),
    "Start DateTime" TIMESTAMP,
    "End DateTime" TIMESTAMP,
    "Remarks" TEXT
);

-- Person-MSISDN Table
CREATE TABLE "Person-MSISDN" (
    "ID" INT PRIMARY KEY,
    "Person_ID" INT REFERENCES "Person"("ID"),
    "MSISDN_ID" INT REFERENCES "MSISDN"("ID"),
    "StartDate" DATE,
    "EndDate" DATE
);

-- Person-IMEI Table
CREATE TABLE "Person-IMEI" (
    "ID" INT PRIMARY KEY,
    "Person_ID" INT REFERENCES "Person"("ID"),
    "IMEI_ID" INT REFERENCES "IMEI"("ID"),
    "StartDate" DATE,
    "EndDate" DATE
);

-- Person-IMSI Table
CREATE TABLE "Person-IMSI" (
    "ID" INT PRIMARY KEY,
    "Person_ID" INT REFERENCES "Person"("ID"),
    "IMSI_ID" INT REFERENCES "IMSI"("ID"),
    "StartDate" DATE,
    "EndDate" DATE
);

-- MSISDN-IMSI Table
CREATE TABLE "MSISDN-IMSI" (
    "ID" INT PRIMARY KEY,
    "MSISDN_ID" INT REFERENCES "MSISDN"("ID"),
    "IMSI_ID" INT REFERENCES "IMSI"("ID"),
    "StartDate" DATE,
    "EndDate" DATE
);

-- MSISDN-IMEI Table
CREATE TABLE "MSISDN-IMEI" (
    "ID" INT PRIMARY KEY,
    "MSISDN_ID" INT REFERENCES "MSISDN"("ID"),
    "IMEI_ID" INT REFERENCES "IMEI"("ID"),
    "StartDate" DATE,
    "EndDate" DATE
);

-- IMSI-IMEI Table
CREATE TABLE "IMSI-IMEI" (
    "ID" INT PRIMARY KEY,
    "IMSI_ID" INT REFERENCES "IMSI"("ID"),
    "IMEI_ID" INT REFERENCES "IMEI"("ID"),
    "StartDate" DATE,
    "EndDate" DATE
);

-- Calling-Called Table (CDR Data)
CREATE TABLE "Calling-Called" (
    "Sub No" VARCHAR(20),
    "Date of Call" VARCHAR(20),
    "Ans Time" VARCHAR(20),
    "Duration of Call" VARCHAR(20),
    "Day of Call" VARCHAR(10),
    "Hour of Call" INT,
    "Destination No." VARCHAR(20),
    "IMEI" VARCHAR(20),
    "IMSI" VARCHAR(20),
    "Call Direction" VARCHAR(10),
    "Forwarded/Roaming No" VARCHAR(20),
    "Remarks" VARCHAR(255),
    "Sub Country" VARCHAR(50),
    "Sub Telco" VARCHAR(50),
    "Sub Foreign Country" VARCHAR(50),
    "Dest Foreign Country" VARCHAR(50)
);

-- Re-enable Foreign Key checks is done at the end of the shell script.
-- SET session_replication_role = default;