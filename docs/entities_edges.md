# Nodea
12 Nodes:
- Person
- Mission
- Project
- Place
- Building
- Carpark
- Vehicle
- BTS
- IMEI
- IMSI
- MSISDN
- Telco

# Edges
16 Edges:
- Person-MSIISDN
- Person-IMEI
- Person-IMSI
- Person-Place
- Project-POI 
- Mission-POI 
- Person-Relationship
- Relationship-Pair
- Person-Vehicle
- Carpark-Vehicle
- IMSI-IMEI
- MSIISDN-IMEI
- MSIISDN-IMSI
- Dyn List
- Relationship_Pair

# Relationships Top Level
- Person <- Person-Place -> Place
- Place <-> Building
- Building <-> Carpark  [Carpark.Carpark_Address -> Building.block]
- Carpark <- Carpark-Vehicle -> Vehicle
- Person <- Person-Vehicle -> Vehicle
- Person <- Person-Relationship<->Relationship-Pair -> Person
- Person <- Person-IMEI -> IMEI
- Person <- Person-IMSI -> IMSI
- Person <- Person-MSIISDN -> MSIISDN
- Building <-> BTS
- Telco <-> IMSI <- IMSI-IMEI -> IMEI
- MSIISDN <- MSIISDN-IMSI -> IMSI
- MSIISDN <- MSIISDN-IMEI -> IMEI
- Person <- Person-POI <-> Mission POI -> Mission

# Relationships Deeper Level
- Person-Place.Person_ID=Person.ID, Person-Place.Place_ID=Place.ID
- Place.Building_ID = Building.ID
- Carpark belongs to Building. Carpark.Carpark_Adress = Building.ID
- BTS belongs to Building. BTS.Building_ID = Building.ID
- Person-Vehicle.Person ID=Person.ID, Person-Vehicle.Vehicle_ID = Vehicle.ID
- Carpark-Vehicle.Vehicle_ID = Vehicle.ID, Carpark-Vehicle.Carpark_ID = Carpark.ID

- Person-Relationship.From_Person_ID=Person.ID, Person-Relationship.To_Person_ID=Person.ID, Person-Relationship.Relationship_Pair_ID=Relationship_Pair.ID, Relationship_Pair.Direct_Relationship=Dyn List.ID, Relationship_Pair.Inverse_Relationship=Dyn List.ID
- Project_POI.Persion_ID=Person.ID, Project-POI.Project_ID = Project.ID, Mission.Project_ID = Project.ID, Mission-POI.Mission_ID = Mission.ID, Mission-POI.Project_POI_ID = Project-POI.ID

- Person-IMEI.Person_ID=Person.ID, Person-IMEI.IMEI.ID=IMEI.ID
- Person-IMSI.Person_ID=Person.ID, Person-IMSI.IMSI.ID=IMSI.ID, IMSI.Telco_ID=Telco.ID, IMSI-IMEI.IMEI_ID=IMEI.ID, IMSI-IMEI.IMSI_ID=IMSI.ID
- Person-MSIISDN.Person_ID=Person.ID, Person-MSIISDN.MSIISDN_ID=MSIISDN.ID, MSIISDN-IMSI.MSIISDN_ID=MSIISDN.ID, MSIISDN-IMSI.IMSI_ID=IMSI.ID

- Calling-Called.Sub No = Person.Telephone, Calling-Called.Destination No. = Person.Telephone [if found] else create an MOBILE_DEVICE and BUSINESS_SERVICE Entities and do a link if the field is not blank]

This two-entity approach ensures that every destination that is not a PERSON has a clear place:

Check for Named Entity or Toll-Free Prefix: If the entry is a text name or starts with a known business prefix (like 1800 or 6 followed by certain known large business prefixes), assign it to BUSINESS_SERVICE.

Check for Singapore Mobile Prefix (8 or 9): If the entry is an 8-digit number starting with 8 or 9 and is not a known business number, assign it to MOBILE_DEVICE.

Check for Singapore Landline Prefix (6): If the entry is an 8-digit number starting with 6 and is not a known business number, assign it to MOBILE_DEVICE (as a general catch-all for unknown numbers).

Catch-All (Short Codes, Odd Formats): All remaining entries (like CHANGI, 7, 4.47489E+11) would also be assigned to MOBILE_DEVICE unless they can be firmly mapped to a business.


Calling-Called.Call Direction
- OG = Outgoing
- IC = Incoming
- MO = Message Outgoing
- MI = Message Incoming
- Data = Data
- CF = Call Forward

