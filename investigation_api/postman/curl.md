# Intro
Phase 1: Target Identification
Phase 2: Pattern Analysis
Phase 3:  Risk Scoring
<<<<<<< HEAD
# health

curl localhost:8056/liveness
curl localhost:8056/health
=======
>>>>>>> a36ca16 (investigation)

# Person Overview
curl localhost:8056/api/v1/investigation/phase1/overview/1

{"connections":644,"devices":3,"missions":2,"person":{"id":164851768,"label":"person","properties":{"Gender":"Male","ID No":"S1234567A","IMEI":"356642156307893","IMSI":"525016303430678","Name":"Lim Wei Sheng","Nationality":"Singaporean","Passport Number":"K12837465","Race":"Chinese","Telephone":"98235000","pg_id":"1"}},"projects":1,"vehicles":2}

# Person Network Graph
curl localhost:8056/api/v1/investigation/phase1/network-graph/2

{"edges":[{"label":"HAS_MSISDN","properties":{"StartDate":"2020-04-23"},"source":83927288,"target":124911656},{"label":"HAS_IMEI","properties":{"StartDate":"2008-10-05"},"source":83927288,"target":123863040},{"label":"HAS_IMSI","properties":{},"source":83927288,"target":123932840},{"label":"VISITED","properties":{"Start_Date":"1992-09-03","Type":3001},"source":83927288,"target":84254968},{"label":"VISITED","properties":{"Description":"Staying with Parent","Start_Date":"1992-09-03","Type":3001},"source":83927288,"target":125169704},{"label":"WORKS_ON","properties":{},"source":83927288,"target":1024160},{"label":"COMMUNICATED_WITH","properties":{"ans_time":"14:40:57","call_direction":"IC","date_of_call":"18/07/2025","day_of_call":"Fri","duration_sec":8,"imei":"","imsi":"","remarks":"","sub_telco":"Zero1"},"source":83927288,"target":1151136},{"label":"COMMUNICATED_WITH","properties":{"ans_time":"13:10:18","call_direction":"OG","date_of_call":"27/07/2025","day_of_call":"Sun","duration_sec":52,"imei":"","imsi":"","remarks":"","sub_telco":"Zero1"},"source":83927288,"target":1155232},{"label":"COMMUNICATED_WITH","properties":{"ans_time":"12:48:58","call_direction":"IC","date_of_call":"14/07/2025","day_of_call":"Mon","duration_sec":255,"imei":"","imsi":"","remarks":"","sub_telco":"Zero1"},"source":83927288,"target":84513016},{"label":"COMMUNICATED_WITH","properties":{"ans_time":"16:21:14","call_direction":"IC","date_of_call":"31/07/2025","day_of_call":"Thu","duration_sec":17,"imei":"","imsi":"","remarks":"","sub_telco":"Zero1"},"source":83927288,"target":84517112},{"label":"COMMUNICATED_WITH","properties":{"ans_time":"14:51:02","call_direction":"OG","date_of_call":"17/07/2025","day_of_call":"Thu","duration_sec":147,"imei":"","imsi":"","remarks":"","sub_telco":"Zero1"},"source":83927288,"target":124219560},{"label":"COMMUNICATED_WITH","properties":{"ans_time":"14:59:15","call_direction":"IC","date_of_call":"17/07/2025","day_of_call":"Thu","duration_sec":23,"imei":"","imsi":"","remarks":"","sub_telco":"Zero1"},"source":83927288,"target":124219560},{"label":"COMMUNICATED_WITH","properties":{"ans_time":"17:10:43","call_direction":"IC","date_of_call":"14/07/2025","day_of_call":"Mon","duration_sec":39,"imei":"","imsi":"","remarks":"","sub_telco":"Zero1"},"source":83927288,"target":125452328},{"label":"HAS_RELATIONSHIP","properties":{},"source":83927288,"target":84410616},{"label":"HAS_RELATIONSHIP","properties":{},"source":83927288,"target":124059648},{"label":"HAS_RELATIONSHIP","properties":{},"source":83927288,"target":124108968},{"label":"IS_TARGET_OF","properties":{},"source":42082424,"target":83927288},{"label":"IS_TARGET_OF","properties":{},"source":84386040,"target":83927288},{"label":"IS_TARGET_OF","properties":{},"source":125354024,"target":83927288}],"vertices":[{"id":83927288,"label":"person","properties":{"properties":{"Gender":"Female","ID No":"S2345678B","IMEI":"864372918374615","IMSI":"525019374615204","Name":"Tan Mei Ling","Nationality":"Singaporean","Passport Number":"K83726451","Race":"Chinese","Telephone":"91113333","pg_id":"2"}}},{"id":124911656,"label":"msisdn","properties":{"properties":{"Sub_Country":"Singapore","pg_id":"2"}}},{"id":123863040,"label":"imei","properties":{"properties":{"IMEI":"864372918374615","Type":9001,"pg_id":"2"}}},{"id":123932840,"label":"imsi","properties":{"properties":{"IMSI":"525019374615204","Telco_ID":1,"pg_id":"2"}}},{"id":84254968,"label":"place","properties":{"properties":{"Building_ID":24,"Level":8,"Unit_Number":"122","pg_id":"11"}}},{"id":125169704,"label":"place","properties":{"properties":{"Building_ID":33,"Level":4,"Unit_Number":"55","pg_id":"9"}}},{"id":1024160,"label":"project","properties":{"properties":{"Name":"Project Alpha","Start_Date":"2025-11-17","Status":"New","pg_id":"101"}}},{"id":1151136,"label":"mobile_device","properties":{"properties":{"Telephone":"87555712","pg_id":"87555712","type":"mobile_device"}}},{"id":1155232,"label":"mobile_device","properties":{"properties":{"Telephone":"80287020","pg_id":"80287020","type":"mobile_device"}}},{"id":84513016,"label":"business_service","properties":{"properties":{"Telephone":"69822025","pg_id":"69822025","type":"business_service"}}},{"id":84517112,"label":"mobile_device","properties":{"properties":{"Telephone":"80350290","pg_id":"80350290","type":"mobile_device"}}},{"id":124219560,"label":"business_service","properties":{"properties":{"Telephone":"67435411","pg_id":"67435411","type":"business_service"}}},{"id":125452328,"label":"mobile_device","properties":{"properties":{"Telephone":"98183999","pg_id":"98183999","type":"mobile_device"}}},{"id":84410616,"label":"person_relationship","properties":{"properties":{"end_date":"None","pg_id":"36","remarks":"gf-bf","start_date":"2020-01-01"}}},{"id":124059648,"label":"person_relationship","properties":{"properties":{"end_date":"None","pg_id":"4","remarks":"siblings","start_date":"1992-09-03"}}},{"id":124108968,"label":"person_relationship","properties":{"properties":{"end_date":"None","pg_id":"7","remarks":"cousin","start_date":"1998-02-10"}}},{"id":42082424,"label":"person_relationship","properties":{"properties":{"end_date":"None","pg_id":"8","remarks":"cousin","start_date":"1998-02-10"}}},{"id":84386040,"label":"person_relationship","properties":{"properties":{"end_date":"None","pg_id":"3","remarks":"siblings","start_date":"1992-09-03"}}},{"id":125354024,"label":"person_relationship","properties":{"properties":{"end_date":"None","pg_id":"35","remarks":"bf-gf","start_date":"2020-01-01"}}}]}


# Person degree Analysis
curl localhost:8056/api/v1/investigation/phase1/degree-analysis/2

{"degree_counts":{"0":181},"total_edges":19,"total_nodes":180}

# Person time line
curl localhost:8056/api/v1/investigation/phase1/timeline/2

[{"details":{"ans_time":"12:48:58","call_direction":"IC","date_of_call":"14/07/2025","day_of_call":"Mon","duration_sec":255,"imei":"","imsi":"","remarks":"","sub_telco":"Zero1"},"entity":{"id":84513016,"label":"business_service","properties":{"Telephone":"69822025","pg_id":"69822025","type":"business_service"}},"timestamp":"14/07/2025","type":"call"},{"details":{"ans_time":"17:10:43","call_direction":"IC","date_of_call":"14/07/2025","day_of_call":"Mon","duration_sec":39,"imei":"","imsi":"","remarks":"","sub_telco":"Zero1"},"entity":{"id":125452328,"label":"mobile_device","properties":{"Telephone":"98183999","pg_id":"98183999","type":"mobile_device"}},"timestamp":"14/07/2025","type":"call"},{"details":{"ans_time":"14:51:02","call_direction":"OG","date_of_call":"17/07/2025","day_of_call":"Thu","duration_sec":147,"imei":"","imsi":"","remarks":"","sub_telco":"Zero1"},"entity":{"id":124219560,"label":"business_service","properties":{"Telephone":"67435411","pg_id":"67435411","type":"business_service"}},"timestamp":"17/07/2025","type":"call"},{"details":{"ans_time":"14:59:15","call_direction":"IC","date_of_call":"17/07/2025","day_of_call":"Thu","duration_sec":23,"imei":"","imsi":"","remarks":"","sub_telco":"Zero1"},"entity":{"id":124219560,"label":"business_service","properties":{"Telephone":"67435411","pg_id":"67435411","type":"business_service"}},"timestamp":"17/07/2025","type":"call"},{"details":{"ans_time":"14:40:57","call_direction":"IC","date_of_call":"18/07/2025","day_of_call":"Fri","duration_sec":8,"imei":"","imsi":"","remarks":"","sub_telco":"Zero1"},"entity":{"id":1151136,"label":"mobile_device","properties":{"Telephone":"87555712","pg_id":"87555712","type":"mobile_device"}},"timestamp":"18/07/2025","type":"call"},{"details":{"Start_Date":"1992-09-03","Type":3001},"entity":{"id":84254968,"label":"place","properties":{"Building_ID":24,"Level":8,"Unit_Number":"122","pg_id":"11"}},"timestamp":"1992-09-03","type":"visit"},{"details":{"Description":"Staying with Parent","Start_Date":"1992-09-03","Type":3001},"entity":{"id":125169704,"label":"place","properties":{"Building_ID":33,"Level":4,"Unit_Number":"55","pg_id":"9"}},"timestamp":"1992-09-03","type":"visit"},{"details":{"ans_time":"13:10:18","call_direction":"OG","date_of_call":"27/07/2025","day_of_call":"Sun","duration_sec":52,"imei":"","imsi":"","remarks":"","sub_telco":"Zero1"},"entity":{"id":1155232,"label":"mobile_device","properties":{"Telephone":"80287020","pg_id":"80287020","type":"mobile_device"}},"timestamp":"27/07/2025","type":"call"},{"details":{"ans_time":"16:21:14","call_direction":"IC","date_of_call":"31/07/2025","day_of_call":"Thu","duration_sec":17,"imei":"","imsi":"","remarks":"","sub_telco":"Zero1"},"entity":{"id":84517112,"label":"mobile_device","properties":{"Telephone":"80350290","pg_id":"80350290","type":"mobile_device"}},"timestamp":"31/07/2025","type":"call"}]

# Person Connections
<<<<<<< HEAD
curl localhost:8056/api/v1/investigation/phase1/connections/2
=======
curl localhost:80561/api/v1/investigation/phase1/connections/2
>>>>>>> a36ca16 (investigation)

[{"id":"87555712","label":"mobile_device","properties":{"name":"Unknown","props":{"ans_time":"14:40:57","call_direction":"IC","date_of_call":"18/07/2025","day_of_call":"Fri","duration_sec":8,"imei":"","imsi":"","remarks":"","sub_telco":"Zero1"},"rel":"COMMUNICATED_WITH"}},{"id":"80287020","label":"mobile_device","properties":{"name":"Unknown","props":{"ans_time":"13:10:18","call_direction":"OG","date_of_call":"27/07/2025","day_of_call":"Sun","duration_sec":52,"imei":"","imsi":"","remarks":"","sub_telco":"Zero1"},"rel":"COMMUNICATED_WITH"}},{"id":"69822025","label":"business_service","properties":{"name":"Unknown","props":{"ans_time":"12:48:58","call_direction":"IC","date_of_call":"14/07/2025","day_of_call":"Mon","duration_sec":255,"imei":"","imsi":"","remarks":"","sub_telco":"Zero1"},"rel":"COMMUNICATED_WITH"}},{"id":"80350290","label":"mobile_device","properties":{"name":"Unknown","props":{"ans_time":"16:21:14","call_direction":"IC","date_of_call":"31/07/2025","day_of_call":"Thu","duration_sec":17,"imei":"","imsi":"","remarks":"","sub_telco":"Zero1"},"rel":"COMMUNICATED_WITH"}},{"id":"67435411","label":"business_service","properties":{"name":"Unknown","props":{"ans_time":"14:51:02","call_direction":"OG","date_of_call":"17/07/2025","day_of_call":"Thu","duration_sec":147,"imei":"","imsi":"","remarks":"","sub_telco":"Zero1"},"rel":"COMMUNICATED_WITH"}},{"id":"67435411","label":"business_service","properties":{"name":"Unknown","props":{"ans_time":"14:59:15","call_direction":"IC","date_of_call":"17/07/2025","day_of_call":"Thu","duration_sec":23,"imei":"","imsi":"","remarks":"","sub_telco":"Zero1"},"rel":"COMMUNICATED_WITH"}},{"id":"98183999","label":"mobile_device","properties":{"name":"Unknown","props":{"ans_time":"17:10:43","call_direction":"IC","date_of_call":"14/07/2025","day_of_call":"Mon","duration_sec":39,"imei":"","imsi":"","remarks":"","sub_telco":"Zero1"},"rel":"COMMUNICATED_WITH"}},{"id":"36","label":"person_relationship","properties":{"name":"Unknown","props":{},"rel":"HAS_RELATIONSHIP"}},{"id":"4","label":"person_relationship","properties":{"name":"Unknown","props":{},"rel":"HAS_RELATIONSHIP"}},{"id":"7","label":"person_relationship","properties":{"name":"Unknown","props":{},"rel":"HAS_RELATIONSHIP"}},{"id":"2","label":"msisdn","properties":{"name":"Unknown","props":{"StartDate":"2020-04-23"},"rel":"HAS_MSISDN"}},{"id":"2","label":"imei","properties":{"name":"Unknown","props":{"StartDate":"2008-10-05"},"rel":"HAS_IMEI"}},{"id":"2","label":"imsi","properties":{"name":"Unknown","props":{},"rel":"HAS_IMSI"}},{"id":"11","label":"place","properties":{"name":"Unknown","props":{"Start_Date":"1992-09-03","Type":3001},"rel":"VISITED"}},{"id":"9","label":"place","properties":{"name":"Unknown","props":{"Description":"Staying with Parent","Start_Date":"1992-09-03","Type":3001},"rel":"VISITED"}},{"id":"101","label":"project","properties":{"name":"Project Alpha","props":{},"rel":"WORKS_ON"}},{"id":"12","label":"person","properties":{"name":"Ong Zhi Yang","props":{"id":84410616,"label":"person_relationship","properties":{"end_date":"None","pg_id":"36","remarks":"gf-bf","start_date":"2020-01-01"}},"rel":"Girlfriend"}},{"id":"16","label":"person","properties":{"name":"Tan Hui Xin","props":{"id":124059648,"label":"person_relationship","properties":{"end_date":"None","pg_id":"4","remarks":"siblings","start_date":"1992-09-03"}},"rel":"Sibling"}},{"id":"5","label":"person","properties":{"name":"Tan Jia Hui","props":{"id":124108968,"label":"person_relationship","properties":{"end_date":"None","pg_id":"7","remarks":"cousin","start_date":"1998-02-10"}},"rel":"Cousins"}},{"id":"5","label":"person","properties":{"name":"Tan Jia Hui","props":{"id":42082424,"label":"person_relationship","properties":{"end_date":"None","pg_id":"8","remarks":"cousin","start_date":"1998-02-10"}},"rel":"Cousins"}},{"id":"16","label":"person","properties":{"name":"Tan Hui Xin","props":{"id":84386040,"label":"person_relationship","properties":{"end_date":"None","pg_id":"3","remarks":"siblings","start_date":"1992-09-03"}},"rel":"Sibling"}},{"id":"12","label":"person","properties":{"name":"Ong Zhi Yang","props":{"id":125354024,"label":"person_relationship","properties":{"end_date":"None","pg_id":"35","remarks":"bf-gf","start_date":"2020-01-01"}},"rel":"Boyfriend"}}]

# Person communication pattern

curl localhost:8056/api/v1/investigation/phase2/communication-patterns/2

{"call_directions":{"IC":5,"OG":2},"hourly_pattern":{"12":1,"13":1,"14":3,"16":1,"17":1},"top_contacts":{"67435411":2,"69822025":1,"80287020":1,"80350290":1,"87555712":1,"98183999":1},"total_calls":7,"unique_contacts":6}

# Person location pattern
curl localhost:8056/api/v1/investigation/phase2/location-patterns/2

{"frequent_locations":{"MARINE CRESCENT GARDENS":1,"MARINE CRESCENT VILLE":1},"location_types":{"HDB Blocks":2},"total_visits":2,"unique_locations":2}

# Person temporal pattern
curl localhost:8056/api/v1/investigation/phase2/temporal-patterns/2

{"day_distribution":{"14/07/2025":2,"17/07/2025":2,"18/07/2025":1,"1992-09-03":2,"27/07/2025":1,"31/07/2025":1},"hour_distribution":{"00":9},"monthly_trend":{"14/07/2025":2,"17/07/2025":2,"18/07/2025":1,"1992-09-03":2,"27/07/2025":1,"31/07/2025":1},"peak_hours":{"00":9}}


# Person association pattern
curl localhost:8056/api/v1/investigation/phase2/association-patterns/2

{"communication_frequency":0,"relationship_types":{"Boyfriend":1,"Cousins":2,"Girlfriend":1,"Sibling":2},"shared_locations":0,"total_associates":3}

# Person calls
curl localhost:8056/api/v1/person/2/calls

[{"edge_props":{"ans_time":"14:40:57","call_direction":"IC","date_of_call":"18/07/2025","day_of_call":"Fri","duration_sec":8,"imei":"","imsi":"","remarks":"","sub_telco":"Zero1"},"target_props":{"id":1151136,"label":"mobile_device","properties":{"Telephone":"87555712","pg_id":"87555712","type":"mobile_device"}}},{"edge_props":{"ans_time":"13:10:18","call_direction":"OG","date_of_call":"27/07/2025","day_of_call":"Sun","duration_sec":52,"imei":"","imsi":"","remarks":"","sub_telco":"Zero1"},"target_props":{"id":1155232,"label":"mobile_device","properties":{"Telephone":"80287020","pg_id":"80287020","type":"mobile_device"}}},{"edge_props":{"ans_time":"12:48:58","call_direction":"IC","date_of_call":"14/07/2025","day_of_call":"Mon","duration_sec":255,"imei":"","imsi":"","remarks":"","sub_telco":"Zero1"},"target_props":{"id":84513016,"label":"business_service","properties":{"Telephone":"69822025","pg_id":"69822025","type":"business_service"}}},{"edge_props":{"ans_time":"16:21:14","call_direction":"IC","date_of_call":"31/07/2025","day_of_call":"Thu","duration_sec":17,"imei":"","imsi":"","remarks":"","sub_telco":"Zero1"},"target_props":{"id":84517112,"label":"mobile_device","properties":{"Telephone":"80350290","pg_id":"80350290","type":"mobile_device"}}},{"edge_props":{"ans_time":"14:51:02","call_direction":"OG","date_of_call":"17/07/2025","day_of_call":"Thu","duration_sec":147,"imei":"","imsi":"","remarks":"","sub_telco":"Zero1"},"target_props":{"id":124219560,"label":"business_service","properties":{"Telephone":"67435411","pg_id":"67435411","type":"business_service"}}},{"edge_props":{"ans_time":"14:59:15","call_direction":"IC","date_of_call":"17/07/2025","day_of_call":"Thu","duration_sec":23,"imei":"","imsi":"","remarks":"","sub_telco":"Zero1"},"target_props":{"id":124219560,"label":"business_service","properties":{"Telephone":"67435411","pg_id":"67435411","type":"business_service"}}},{"edge_props":{"ans_time":"17:10:43","call_direction":"IC","date_of_call":"14/07/2025","day_of_call":"Mon","duration_sec":39,"imei":"","imsi":"","remarks":"","sub_telco":"Zero1"},"target_props":{"id":125452328,"label":"mobile_device","properties":{"Telephone":"98183999","pg_id":"98183999","type":"mobile_device"}}}]

# Person parking history

curl localhost:8056/api/v1/investigation/phase2/parking-history/1

[{"b":{"id":84091128,"label":"building","properties":{"Block":"12A","Building_Name":"MARINE TERRACE BREEZE","Building_Type":"Multi Storey Car Park (MSCP)","Postal_Code":"441012","Road_Name":"MARINE TERRACE","pg_id":"82"}},"c":{"id":123981824,"label":"carpark","properties":{"Carpark_Address":82,"Name":"12A MARINE TERRACE BREEZE MSCP","pg_id":"3"}},"e":{"Entry_DateTime":"2025-11-01 10:00:00","Exit_DateTime":"2025-11-01 12:23:00"},"v":{"id":1020064,"label":"vehicle","properties":{"Model":5004,"Registration_Number":"SJA8832H","Year_Made":2020,"pg_id":"2"}}},{"b":{"id":123986088,"label":"building","properties":{"Block":"47A","Building_Name":"MARINE CRESCENT GARDENS","Building_Type":"Multi Storey Car Park (MSCP)","Postal_Code":"441047","Road_Name":"MARINE CRESCENT","pg_id":"99"}},"c":{"id":123985920,"label":"carpark","properties":{"Carpark_Address":99,"Name":"47A MARINE CRESCENT GARDENS MSCP","pg_id":"6"}},"e":{"Entry_DateTime":"2025-11-03 16:32:00","Exit_DateTime":"2025-11-03 16:59:00"},"v":{"id":1020064,"label":"vehicle","properties":{"Model":5004,"Registration_Number":"SJA8832H","Year_Made":2020,"pg_id":"2"}}},{"b":{"id":41939064,"label":"building","properties":{"Block":"16A","Building_Name":"MARINE TERRACE BREEZE","Building_Type":"Multi Storey Car Park (MSCP)","Postal_Code":"441016","Road_Name":"MARINE TERRACE","pg_id":"87"}},"c":{"id":124035240,"label":"carpark","properties":{"Carpark_Address":87,"Name":"16A MARINE TERRACE BREEZE MSCP","pg_id":"4"}},"e":{"Entry_DateTime":"2025-11-03 15:00:00","Exit_DateTime":"2025-11-03 16:33:00"},"v":{"id":1020064,"label":"vehicle","properties":{"Model":5004,"Registration_Number":"SJA8832H","Year_Made":2020,"pg_id":"2"}}},{"b":{"id":41939064,"label":"building","properties":{"Block":"16A","Building_Name":"MARINE TERRACE BREEZE","Building_Type":"Multi Storey Car Park (MSCP)","Postal_Code":"441016","Road_Name":"MARINE TERRACE","pg_id":"87"}},"c":{"id":124035240,"label":"carpark","properties":{"Carpark_Address":87,"Name":"16A MARINE TERRACE BREEZE MSCP","pg_id":"4"}},"e":{"Entry_DateTime":"2025-11-02 11:44:00","Exit_DateTime":"2025-11-02 14:20:00"},"v":{"id":42025080,"label":"vehicle","properties":{"Model":5003,"Registration_Number":"SKE2145P","Year_Made":2018,"pg_id":"1"}}},{"b":{"id":84087032,"label":"building","properties":{"Block":"89","Building_Name":"WHIZKID PRESCHOOL CENTER PTE LTD","Building_Type":"Multi Storey Car Park (MSCP)","Postal_Code":"440089","Road_Name":"MARINE PARADE CENTRAL","pg_id":"80"}},"c":{"id":165007416,"label":"carpark","properties":{"Carpark_Address":80,"Name":"WHIZKID PRESCHOOL CENTER PTE LTD MSCP","pg_id":"2"}},"e":{"Entry_DateTime":"2025-11-01 08:01:00","Exit_DateTime":"2025-11-01 08:20:00"},"v":{"id":42025080,"label":"vehicle","properties":{"Model":5003,"Registration_Number":"SKE2145P","Year_Made":2018,"pg_id":"1"}}},{"b":{"id":84087032,"label":"building","properties":{"Block":"89","Building_Name":"WHIZKID PRESCHOOL CENTER PTE LTD","Building_Type":"Multi Storey Car Park (MSCP)","Postal_Code":"440089","Road_Name":"MARINE PARADE CENTRAL","pg_id":"80"}},"c":{"id":165007416,"label":"carpark","properties":{"Carpark_Address":80,"Name":"WHIZKID PRESCHOOL CENTER PTE LTD MSCP","pg_id":"2"}},"e":{"Entry_DateTime":"2025-11-02 07:55:00","Exit_DateTime":"2025-11-02 08:10:00"},"v":{"id":42025080,"label":"vehicle","properties":{"Model":5003,"Registration_Number":"SKE2145P","Year_Made":2018,"pg_id":"1"}}},{"b":{"id":84087032,"label":"building","properties":{"Block":"89","Building_Name":"WHIZKID PRESCHOOL CENTER PTE LTD","Building_Type":"Multi Storey Car Park (MSCP)","Postal_Code":"440089","Road_Name":"MARINE PARADE CENTRAL","pg_id":"80"}},"c":{"id":165007416,"label":"carpark","properties":{"Carpark_Address":80,"Name":"WHIZKID PRESCHOOL CENTER PTE LTD MSCP","pg_id":"2"}},"e":{"Entry_DateTime":"2025-11-03 08:01:00","Exit_DateTime":"2025-11-03 08:16:00"},"v":{"id":42025080,"label":"vehicle","properties":{"Model":5003,"Registration_Number":"SKE2145P","Year_Made":2018,"pg_id":"1"}}}]

>>>>>>> a36ca16 (investigation)
# Risk Assessment
curl localhost:8056/api/v1/investigation/phase3/risk-assessment/2

{"overall_risk_level":"minimal","risk_factors":[{"description":"Extensive network connections","score":0.38,"type":"network"},{"description":"Communicates with high-risk entities","score":0,"type":"communication"},{"description":"Frequent visits to sensitive locations","score":0,"type":"location"},{"description":"Unusual activity timing","score":0,"type":"temporal"}],"risk_score":{"details":{"association":{"high_risk_count":0,"score":0,"suspicious_relations":0},"behavioral":{"duration":77.28571428571429,"frequency":7,"score":0.3264404761904762,"unique_contacts":6},"location":0,"network":{"connections":19,"density":0.05555555555555555,"score":0.2177777777777778},"temporal":0},"overall":0.10884365079365081}}

curl localhost:8056/api/v1/investigation/phase3/risk-assessment/1

{"overall_risk_level":"high","risk_factors":[{"description":"Extensive network connections","score":{"Scale":1,"UnscaledValue":10},"type":"network"},{"description":"Communicates with high-risk entities","score":0,"type":"communication"},{"description":"Frequent visits to sensitive locations","score":0,"type":"location"},{"description":"Unusual activity timing","score":{"Scale":1,"UnscaledValue":10},"type":"temporal"}],"risk_score":{"details":{"association":{"high_risk_count":0,"score":0,"suspicious_relations":0},"behavioral":{"duration":4267.15923566879,"frequency":628,"score":1,"unique_contacts":67},"location":0,"network":{"connections":644,"density":0.0015552099533437014,"score":1},"temporal":1},"overall":0.6}}

# Comparative Analysis

curl localhost:8056/api/v1/investigation/phase3/comparative-analysis/2

{"peer_average":{"avg_calls":135.04166666666666,"avg_connections":161.54166666666666,"avg_locations":0.5416666666666666},"percentile":87.5,"similar_profiles":[{"connections":15,"id":"4","name":"Jonathan Lee Jun Hao","similarity_score":0.8857142857142857},{"connections":26,"id":"12","name":"Ong Zhi Yang","similarity_score":0.8478260869565217},{"connections":30,"id":"20","name":"Lim Yi Heng","similarity_score":0.78},{"connections":32,"id":"6","name":"Ng Sheng Yu","similarity_score":0.75},{"connections":11,"id":"15","name":"Chen Mei Qi","similarity_score":0.7419354838709677}],"target_stats":{"calls":7,"connections":19,"locations":2,"vehicles":0}}

>curl localhost:8056/api/v1/investigation/phase3/comparative-analysis/1
{"peer_average":{"avg_calls":109.16666666666667,"avg_connections":135.5,"avg_locations":0.5416666666666666},"percentile":4.166666666666666,"similar_profiles":[{"connections":441,"id":"11","name":"Sim Mei Xuan","similarity_score":0.8130755064456722},{"connections":995,"id":"13","name":"Chong Li Ting","similarity_score":0.7859756097560976},{"connections":283,"id":"19","name":"Vikram s/o Anandan","similarity_score":0.6109913793103448},{"connections":225,"id":"22","name":"Farah Binte Musa","similarity_score":0.5183908045977011},{"connections":204,"id":"21","name":"Quek Jing Wen","similarity_score":0.4817432273262662}],"target_stats":{"calls":628,"connections":644,"locations":2,"vehicles":2}}

<<<<<<< HEAD
# Parking History
curl localhost:8056/api/v1/investigation/phase2/parking-history/1

[
    {
        "b": {
            "id": 84091128,
            "label": "building",
            "properties": {
                "Block": "12A",
                "Building_Name": "MARINE TERRACE BREEZE",
                "Building_Type": "Multi Storey Car Park (MSCP)",
                "Postal_Code": "441012",
                "Road_Name": "MARINE TERRACE",
                "pg_id": "82"
            }
        },
        "c": {
            "id": 123981824,
            "label": "carpark",
            "properties": {
                "Carpark_Address": 82,
                "Name": "12A MARINE TERRACE BREEZE MSCP",
                "pg_id": "3"
            }
        },
        "e": {
            "Entry_DateTime": "2025-11-01 10:00:00",
            "Exit_DateTime": "2025-11-01 12:23:00"
        },
        "v": {
            "id": 1020064,
            "label": "vehicle",
            "properties": {
                "Model": 5004,
                "Registration_Number": "SJA8832H",
                "Year_Made": 2020,
                "pg_id": "2"
            }
        }
    },
    {
        "b": {
            "id": 123986088,
            "label": "building",
            "properties": {
                "Block": "47A",
                "Building_Name": "MARINE CRESCENT GARDENS",
                "Building_Type": "Multi Storey Car Park (MSCP)",
                "Postal_Code": "441047",
                "Road_Name": "MARINE CRESCENT",
                "pg_id": "99"
            }
        },
        "c": {
            "id": 123985920,
            "label": "carpark",
            "properties": {
                "Carpark_Address": 99,
                "Name": "47A MARINE CRESCENT GARDENS MSCP",
                "pg_id": "6"
            }
        },
        "e": {
            "Entry_DateTime": "2025-11-03 16:32:00",
            "Exit_DateTime": "2025-11-03 16:59:00"
        },
        "v": {
            "id": 1020064,
            "label": "vehicle",
            "properties": {
                "Model": 5004,
                "Registration_Number": "SJA8832H",
                "Year_Made": 2020,
                "pg_id": "2"
            }
        }
    },
    {
        "b": {
            "id": 41939064,
            "label": "building",
            "properties": {
                "Block": "16A",
                "Building_Name": "MARINE TERRACE BREEZE",
                "Building_Type": "Multi Storey Car Park (MSCP)",
                "Postal_Code": "441016",
                "Road_Name": "MARINE TERRACE",
                "pg_id": "87"
            }
        },
        "c": {
            "id": 124035240,
            "label": "carpark",
            "properties": {
                "Carpark_Address": 87,
                "Name": "16A MARINE TERRACE BREEZE MSCP",
                "pg_id": "4"
            }
        },
        "e": {
            "Entry_DateTime": "2025-11-03 15:00:00",
            "Exit_DateTime": "2025-11-03 16:33:00"
        },
        "v": {
            "id": 1020064,
            "label": "vehicle",
            "properties": {
                "Model": 5004,
                "Registration_Number": "SJA8832H",
                "Year_Made": 2020,
                "pg_id": "2"
            }
        }
    },
    {
        "b": {
            "id": 41939064,
            "label": "building",
            "properties": {
                "Block": "16A",
                "Building_Name": "MARINE TERRACE BREEZE",
                "Building_Type": "Multi Storey Car Park (MSCP)",
                "Postal_Code": "441016",
                "Road_Name": "MARINE TERRACE",
                "pg_id": "87"
            }
        },
        "c": {
            "id": 124035240,
            "label": "carpark",
            "properties": {
                "Carpark_Address": 87,
                "Name": "16A MARINE TERRACE BREEZE MSCP",
                "pg_id": "4"
            }
        },
        "e": {
            "Entry_DateTime": "2025-11-02 11:44:00",
            "Exit_DateTime": "2025-11-02 14:20:00"
        },
        "v": {
            "id": 42025080,
            "label": "vehicle",
            "properties": {
                "Model": 5003,
                "Registration_Number": "SKE2145P",
                "Year_Made": 2018,
                "pg_id": "1"
            }
        }
    },
    {
        "b": {
            "id": 84087032,
            "label": "building",
            "properties": {
                "Block": "89",
                "Building_Name": "WHIZKID PRESCHOOL CENTER PTE LTD",
                "Building_Type": "Multi Storey Car Park (MSCP)",
                "Postal_Code": "440089",
                "Road_Name": "MARINE PARADE CENTRAL",
                "pg_id": "80"
            }
        },
        "c": {
            "id": 165007416,
            "label": "carpark",
            "properties": {
                "Carpark_Address": 80,
                "Name": "WHIZKID PRESCHOOL CENTER PTE LTD MSCP",
                "pg_id": "2"
            }
        },
        "e": {
            "Entry_DateTime": "2025-11-01 08:01:00",
            "Exit_DateTime": "2025-11-01 08:20:00"
        },
        "v": {
            "id": 42025080,
            "label": "vehicle",
            "properties": {
                "Model": 5003,
                "Registration_Number": "SKE2145P",
                "Year_Made": 2018,
                "pg_id": "1"
            }
        }
    },
    {
        "b": {
            "id": 84087032,
            "label": "building",
            "properties": {
                "Block": "89",
                "Building_Name": "WHIZKID PRESCHOOL CENTER PTE LTD",
                "Building_Type": "Multi Storey Car Park (MSCP)",
                "Postal_Code": "440089",
                "Road_Name": "MARINE PARADE CENTRAL",
                "pg_id": "80"
            }
        },
        "c": {
            "id": 165007416,
            "label": "carpark",
            "properties": {
                "Carpark_Address": 80,
                "Name": "WHIZKID PRESCHOOL CENTER PTE LTD MSCP",
                "pg_id": "2"
            }
        },
        "e": {
            "Entry_DateTime": "2025-11-02 07:55:00",
            "Exit_DateTime": "2025-11-02 08:10:00"
        },
        "v": {
            "id": 42025080,
            "label": "vehicle",
            "properties": {
                "Model": 5003,
                "Registration_Number": "SKE2145P",
                "Year_Made": 2018,
                "pg_id": "1"
            }
        }
    },
    {
        "b": {
            "id": 84087032,
            "label": "building",
            "properties": {
                "Block": "89",
                "Building_Name": "WHIZKID PRESCHOOL CENTER PTE LTD",
                "Building_Type": "Multi Storey Car Park (MSCP)",
                "Postal_Code": "440089",
                "Road_Name": "MARINE PARADE CENTRAL",
                "pg_id": "80"
            }
        },
        "c": {
            "id": 165007416,
            "label": "carpark",
            "properties": {
                "Carpark_Address": 80,
                "Name": "WHIZKID PRESCHOOL CENTER PTE LTD MSCP",
                "pg_id": "2"
            }
        },
        "e": {
            "Entry_DateTime": "2025-11-03 08:01:00",
            "Exit_DateTime": "2025-11-03 08:16:00"
        },
        "v": {
            "id": 42025080,
            "label": "vehicle",
            "properties": {
                "Model": 5003,
                "Registration_Number": "SKE2145P",
                "Year_Made": 2018,
                "pg_id": "1"
            }
        }
    }
]

# Predictive Co-conspirators
{{API_SERVER}}/api/v1/investigation/phase2/co-conspirators
[
    {
        "person": {
            "id": 41848952,
            "label": "person",
            "properties": {
                "Gender": "Female",
                "ID No": "S9034556Y",
                "IMEI": "354679841123451",
                "IMSI": "525031234567890",
                "Name": "Tan Hui Xin",
                "Nationality": "Singaporean",
                "Passport Number": "K93827165",
                "Race": "Chinese",
                "Telephone": "97661234",
                "centrality_activity": 2,
                "centrality_comm": 28,
                "centrality_social": 4,
                "centrality_total": 41,
                "clustering_coeff": 1.6666666666666667,
                "pg_id": "16"
            }
        },
        "suspect_count": 2
    },
    {
        "person": {
            "id": 83943672,
            "label": "person",
            "properties": {
                "Gender": "Male",
                "ID No": "S2112334W",
                "IMEI": "728461938271650",
                "IMSI": "525012983746521",
                "Name": "Vikram s/o Anandan",
                "Nationality": "Singaporean",
                "Passport Number": "K83726154",
                "Race": "Indian",
                "Telephone": "88755500",
                "centrality_activity": 2,
                "centrality_comm": 246,
                "centrality_social": 3,
                "centrality_total": 283,
                "clustering_coeff": 2.3333333333333335,
                "pg_id": "19"
            }
        },
        "suspect_count": 2
    },
    {
        "person": {
            "id": 124907560,
            "label": "person",
            "properties": {
                "Gender": "Male",
                "ID No": "S9344557A",
                "IMEI": "358519616055882",
                "IMSI": "525016102748899",
                "Name": "Lim Yi Heng",
                "Nationality": "Singaporean",
                "Passport Number": "K72836415",
                "Race": "Chinese",
                "Telephone": "85115988",
                "centrality_activity": 2,
                "centrality_comm": 21,
                "centrality_social": 2,
                "centrality_total": 30,
                "clustering_coeff": 5,
                "pg_id": "20"
            }
        },
        "suspect_count": 2
    },
    {
        "person": {
            "id": 124887080,
            "label": "person",
            "properties": {
                "Gender": "Female",
                "ID No": "S0123456K",
                "IMEI": "714928374615203",
                "IMSI": "525017836451029",
                "Name": "Goh Hui Wen",
                "Nationality": "Singaporean",
                "Passport Number": "K92746102",
                "Race": "Chinese",
                "Telephone": "87910666",
                "centrality_activity": 2,
                "centrality_comm": 27,
                "centrality_social": 3,
                "centrality_total": 38,
                "clustering_coeff": 0,
                "pg_id": "3"
            }
        },
        "suspect_count": 2
    },
    {
        "person": {
            "id": 123908264,
            "label": "person",
            "properties": {
                "Gender": "Male",
                "ID No": "S9012345J",
                "IMEI": "839102746518392",
                "IMSI": "525013849201764",
                "Name": "Arun Raj s/o Manikam",
                "Nationality": "Singaporean",
                "Passport Number": "K73826194",
                "Race": "Indian",
                "Telephone": "87489123",
                "centrality_activity": 1,
                "centrality_comm": 90,
                "centrality_social": 2,
                "centrality_total": 99,
                "clustering_coeff": 7,
                "pg_id": "9"
            }
        },
        "suspect_count": 2
    }
]

# Predictive Stalking Patterns
{{API_SERVER}}/api/v1/investigation/phase2/stalking-patterns
[]

# Predictived Connected Cells
{{API_SERVER}}/api/v1/investigation/phase2/connected-cells
[]

# Mission
curl localhost:8056/api/v1/person/2/missions

{"missions":[{"mission_id":"20001","mission_name":"Mission A","via_project":{"project_id":"101","project_name":"Project Alpha"}},{"mission_id":"20002","mission_name":"Mission B","via_project":{"project_id":"101","project_name":"Project Alpha"}}],"person_id":"1","total_missions":2}


# Dashboard Summary
curl localhost:8056/api/v1/dashboard/summary

{"active_targets":21,"avg_connections":155.84,"avg_risk_score":1,"high_risk_targets":1,"recent_alerts":0,"total_connections":3896,"total_missions":6,"total_persons":25,"total_projects":4}

-25 people being monitored
-4 projects and 6 missions in operation
-84% active rate among monitored individuals
-Maximum risk score indicating high network connectivity
-One high-risk individual with >50 connections

# Dashboard Network Summary
curl localhost:8056/api/v1/dashboard/network-overview

{"avg_degree":7.5030549898167,"connected_persons":6,"density":0.007648374097672478,"edge_types":{"ASSOCIATED_TO_IMEI":25,"ASSOCIATED_TO_IMSI":25,"BELONGS_TO":10,"BELONGS_TO_BUILDING":20,"COMMUNICATED_WITH":3248,"DIRECT_ROLE":15,"FOLLOWS_RULE":36,"HAS_IMEI":25,"HAS_IMSI":25,"HAS_MSISDN":25,"HAS_RELATIONSHIP":36,"INVERSE_ROLE":15,"ISSUED_BY":25,"IS_TARGET_OF":36,"LOCATED_AT":26,"OWNS_VEHICLE":8,"PARKED_AT":13,"PART_OF":6,"USED":25,"VISITED":15,"WORKS_ON":25},"node_types":{"bts":20,"building":227,"business_service":135,"carpark":10,"dyn_list":77,"imei":25,"imsi":25,"mission":6,"mobile_device":274,"msisdn":25,"person":25,"person-relationship":36,"person_relationship":36,"place":26,"project":4,"relationship_pair":15,"telco":6,"vehicle":10},"total_edges":3684,"total_nodes":982}


✅ total_nodes: 982 - Total vertices in the graph
✅ total_edges: 3684 - Total relationships/edges
✅ avg_degree: 7.5 - Average number of connections per vertex (fixed)
✅ density: 0.00765 - Graph density (0.76% of possible connections exist)
✅ connected_persons: 6 - Only 6 out of 25 people are directly connected to other people
✅ node_types - Breakdown of 18 different vertex types
✅ edge_types - Breakdown of 21 different relationship types

Key Business Intelligence:
Sparse Social Network: Only 6 people are directly connected in the social graph (connected_persons: 6), but there are 3248 communication events. This suggests:

Most communications are between people not directly linked by social relationships

The social graph (HAS_RELATIONSHIP, IS_TARGET_OF) is separate from communication patterns

Communication-Heavy System: 3248 COMMUNICATED_WITH edges (88% of all edges!) indicate:

Extensive communication tracking

Possible call/message logging system

Rich behavioral data for analysis

Multi-Layer Graph: Your system tracks:

People (25) with relationships (36)

Devices (274 mobile devices, 25 IMEI/IMSI/MSISDN)

Infrastructure (227 buildings, 20 BTS, 6 telcos)

Operations (4 projects, 6 missions)

Locations (26 places, 10 carparks)

Vehicles (10) and their usage

Low Density Graph: 0.76% density means it's not a fully connected network - typical for real-world social/communication graphs

# Dashboard high risk targets

curl localhost:8056/api/v1/dashboard/high-risk-targets

<<<<<<< HEAD
[{"connections":644,"id":"1","name":"Lim Wei Sheng","recent_activity":[{"vertex_id":"1","vertex_label":"place","vertex_properties":{"Building_ID":24,"Level":5,"Remarks":"Residential","Unit_Number":"111","pg_id":"1"}},{"vertex_id":"21","vertex_label":"place","vertex_properties":{"Building_ID":185,"Level":2,"Unit_Number":"55","pg_id":"21"}},{"vertex_id":"8613808062888","vertex_label":"mobile_device","vertex_properties":{"Telephone":"8613808062888","pg_id":"8613808062888","type":"mobile_device"}},{"vertex_id":"8613808062888","vertex_label":"mobile_device","vertex_properties":{"Telephone":"8613808062888","pg_id":"8613808062888","type":"mobile_device"}},{"vertex_id":"8613808062888","vertex_label":"mobile_device","vertex_properties":{"Telephone":"8613808062888","pg_id":"8613808062888","type":"mobile_device"}}],"risk_score":{"Scale":1,"UnscaledValue":10}},{"connections":283,"id":"19","name":"Vikram s/o Anandan","recent_activity":[{"vertex_id":"21","vertex_label":"place","vertex_properties":{"Building_ID":185,"Level":2,"Unit_Number":"55","pg_id":"21"}},{"vertex_id":"92958771","vertex_label":"mobile_device","vertex_properties":{"Telephone":"92958771","pg_id":"92958771","type":"mobile_device"}},{"vertex_id":"98160609","vertex_label":"mobile_device","vertex_properties":{"Telephone":"98160609","pg_id":"98160609","type":"mobile_device"}},{"vertex_id":"19","vertex_label":"person","vertex_properties":{"Gender":"Male","ID No":"S2112334W","IMEI":"728461938271650","IMSI":"525012983746521","Name":"Vikram s/o Anandan","Nationality":"Singaporean","Passport Number":"K83726154","Race":"Indian","Telephone":"88755500","pg_id":"19"}},{"vertex_id":"19","vertex_label":"person","vertex_properties":{"Gender":"Male","ID No":"S2112334W","IMEI":"728461938271650","IMSI":"525012983746521","Name":"Vikram s/o Anandan","Nationality":"Singaporean","Passport Number":"K83726154","Race":"Indian","Telephone":"88755500","pg_id":"19"}}],"risk_score":{"Scale":1,"UnscaledValue":10}},{"connections":995,"id":"13","name":"Chong Li Ting","recent_activity":[{"vertex_id":"88741333","vertex_label":"mobile_device","vertex_properties":{"Telephone":"88741333","pg_id":"88741333","type":"mobile_device"}},{"vertex_id":"88741333","vertex_label":"mobile_device","vertex_properties":{"Telephone":"88741333","pg_id":"88741333","type":"mobile_device"}},{"vertex_id":"88741333","vertex_label":"mobile_device","vertex_properties":{"Telephone":"88741333","pg_id":"88741333","type":"mobile_device"}},{"vertex_id":"88741333","vertex_label":"mobile_device","vertex_properties":{"Telephone":"88741333","pg_id":"88741333","type":"mobile_device"}},{"vertex_id":"88741333","vertex_label":"mobile_device","vertex_properties":{"Telephone":"88741333","pg_id":"88741333","type":"mobile_device"}}],"risk_score":{"Scale":1,"UnscaledValue":10}},{"connections":108,"id":"25","name":"Jacqueline Lee Mei Qi","recent_activity":[{"vertex_id":"31381211","vertex_label":"mobile_device","vertex_properties":{"Telephone":"31381211","pg_id":"31381211","type":"mobile_device"}},{"vertex_id":"91174177","vertex_label":"mobile_device","vertex_properties":{"Telephone":"91174177","pg_id":"91174177","type":"mobile_device"}},{"vertex_id":"91174177","vertex_label":"mobile_device","vertex_properties":{"Telephone":"91174177","pg_id":"91174177","type":"mobile_device"}},{"vertex_id":"91174177","vertex_label":"mobile_device","vertex_properties":{"Telephone":"91174177","pg_id":"91174177","type":"mobile_device"}},{"vertex_id":"91174177","vertex_label":"mobile_device","vertex_properties":{"Telephone":"91174177","pg_id":"91174177","type":"mobile_device"}}],"risk_score":{"Scale":1,"UnscaledValue":10}},{"connections":441,"id":"11","name":"Sim Mei Xuan","recent_activity":[{"vertex_id":"10","vertex_label":"place","vertex_properties":{"Building_ID":59,"Level":2,"Unit_Number":"33","pg_id":"10"}},{"vertex_id":"92464366","vertex_label":"mobile_device","vertex_properties":{"Telephone":"92464366","pg_id":"92464366","type":"mobile_device"}},{"vertex_id":"92464366","vertex_label":"mobile_device","vertex_properties":{"Telephone":"92464366","pg_id":"92464366","type":"mobile_device"}},{"vertex_id":"92464366","vertex_label":"mobile_device","vertex_properties":{"Telephone":"92464366","pg_id":"92464366","type":"mobile_device"}},{"vertex_id":"92464366","vertex_label":"mobile_device","vertex_properties":{"Telephone":"92464366","pg_id":"92464366","type":"mobile_device"}}],"risk_score":{"Scale":1,"UnscaledValue":10}},{"connections":204,"id":"21","name":"Quek Jing Wen","recent_activity":[{"vertex_id":"86944390","vertex_label":"mobile_device","vertex_properties":{"Telephone":"86944390","pg_id":"86944390","type":"mobile_device"}},{"vertex_id":"86944390","vertex_label":"mobile_device","vertex_properties":{"Telephone":"86944390","pg_id":"86944390","type":"mobile_device"}},{"vertex_id":"86944390","vertex_label":"mobile_device","vertex_properties":{"Telephone":"86944390","pg_id":"86944390","type":"mobile_device"}},{"vertex_id":"86944390","vertex_label":"mobile_device","vertex_properties":{"Telephone":"86944390","pg_id":"86944390","type":"mobile_device"}},{"vertex_id":"86944390","vertex_label":"mobile_device","vertex_properties":{"Telephone":"86944390","pg_id":"86944390","type":"mobile_device"}}],"risk_score":{"Scale":1,"UnscaledValue":10}},{"connections":225,"id":"22","name":"Farah Binte Musa","recent_activity":[{"vertex_id":"91799477","vertex_label":"mobile_device","vertex_properties":{"Telephone":"91799477","pg_id":"91799477","type":"mobile_device"}},{"vertex_id":"91799477","vertex_label":"mobile_device","vertex_properties":{"Telephone":"91799477","pg_id":"91799477","type":"mobile_device"}},{"vertex_id":"91161588","vertex_label":"mobile_device","vertex_properties":{"Telephone":"91161588","pg_id":"91161588","type":"mobile_device"}},{"vertex_id":"91161588","vertex_label":"mobile_device","vertex_properties":{"Telephone":"91161588","pg_id":"91161588","type":"mobile_device"}},{"vertex_id":"89521100","vertex_label":"mobile_device","vertex_properties":{"Telephone":"89521100","pg_id":"89521100","type":"mobile_device"}}],"risk_score":{"Scale":1,"UnscaledValue":10}},{"connections":179,"id":"24","name":"Daniel Foo Wei Ming","recent_activity":[{"vertex_id":"17","vertex_label":"place","vertex_properties":{"Building_ID":10,"Level":6,"Unit_Number":"65","pg_id":"17"}},{"vertex_id":"13","vertex_label":"place","vertex_properties":{"Building_ID":97,"Level":7,"Unit_Number":"90","pg_id":"13"}},{"vertex_id":"86127733","vertex_label":"mobile_device","vertex_properties":{"Telephone":"86127733","pg_id":"86127733","type":"mobile_device"}},{"vertex_id":"86127733","vertex_label":"mobile_device","vertex_properties":{"Telephone":"86127733","pg_id":"86127733","type":"mobile_device"}},{"vertex_id":"98566766","vertex_label":"mobile_device","vertex_properties":{"Telephone":"98566766","pg_id":"98566766","type":"mobile_device"}}],"risk_score":{"Scale":1,"UnscaledValue":10}},{"connections":99,"id":"9","name":"Arun Raj s/o Manikam","recent_activity":[{"vertex_id":"86787777","vertex_label":"mobile_device","vertex_properties":{"Telephone":"86787777","pg_id":"86787777","type":"mobile_device"}},{"vertex_id":"86787777","vertex_label":"mobile_device","vertex_properties":{"Telephone":"86787777","pg_id":"86787777","type":"mobile_device"}},{"vertex_id":"86787777","vertex_label":"mobile_device","vertex_properties":{"Telephone":"86787777","pg_id":"86787777","type":"mobile_device"}},{"vertex_id":"86787777","vertex_label":"mobile_device","vertex_properties":{"Telephone":"86787777","pg_id":"86787777","type":"mobile_device"}},{"vertex_id":"67360151","vertex_label":"business_service","vertex_properties":{"Telephone":"67360151","pg_id":"67360151","type":"business_service"}}],"risk_score":{"Scale":2,"UnscaledValue":99}},{"connections":96,"id":"8","name":"Pravin s/o Kumar","recent_activity":[{"vertex_id":"60401990","vertex_label":"business_service","vertex_properties":{"Telephone":"60401990","pg_id":"60401990","type":"business_service"}},{"vertex_id":"60401990","vertex_label":"business_service","vertex_properties":{"Telephone":"60401990","pg_id":"60401990","type":"business_service"}},{"vertex_id":"60401990","vertex_label":"business_service","vertex_properties":{"Telephone":"60401990","pg_id":"60401990","type":"business_service"}},{"vertex_id":"60401990","vertex_label":"business_service","vertex_properties":{"Telephone":"60401990","pg_id":"60401990","type":"business_service"}},{"vertex_id":"60401990","vertex_label":"business_service","vertex_properties":{"Telephone":"60401990","pg_id":"60401990","type":"business_service"}}],"risk_score":{"Scale":2,"UnscaledValue":96}}]

# Shortest Path 
 
curl localhost:8056/api/v1/person/2/path-to/3

[{"value":[{"id":"2","label":"person","properties":{"Gender":"Female","ID No":"S2345678B","IMEI":"864372918374615","IMSI":"525019374615204","Name":"Tan Mei Ling","Nationality":"Singaporean","Passport Number":"K83726451","Race":"Chinese","Telephone":"91113333","pg_id":"2"},"type":"vertex"},{"id":"WORKS_ON","label":"WORKS_ON","properties":{"edge_type":"WORKS_ON","from":"2","to":"101"},"type":"edge"},{"id":"101","label":"project","properties":{"Name":"Project Alpha","Start_Date":"2025-11-17","Status":"New","pg_id":"101"},"type":"vertex"},{"id":"WORKS_ON","label":"WORKS_ON","properties":{"edge_type":"WORKS_ON","from":"3","to":"101"},"type":"edge"},{"id":"3","label":"person","properties":{"Gender":"Female","ID No":"S0123456K","IMEI":"714928374615203","IMSI":"525017836451029","Name":"Goh Hui Wen","Nationality":"Singaporean","Passport Number":"K92746102","Race":"Chinese","Telephone":"87910666","pg_id":"3"},"type":"vertex"}]}]

# Centrality Analysis

## Refresh Scores (Prerun)
curl -X POST localhost:8056/api/v1/dashboard/centrality/refresh
{"message":"Centrality refresh started in background"}

## Get Results
# Update Centrality [Prerun]
curl -X POST localhost:8056/api/v1/dashboard/centrality/refresh

{"message":"Centrality refresh started in background"}

# Get Centrality
curl localhost:8056/api/v1/dashboard/centrality

[{"activity_degree":1,"communication_degree":579,"name":"Chong Li Ting","person_id":"13","social_degree":0,"total_degree":995},{"activity_degree":3,"communication_degree":628,"name":"Lim Wei Sheng","person_id":"1","social_degree":4,"total_degree":644},{"activity_degree":2,"communication_degree":434,"name":"Sim Mei Xuan","person_id":"11","social_degree":1,"total_degree":441},{"activity_degree":2,"communication_degree":246,"name":"Vikram s/o Anandan","person_id":"19","social_degree":3,"total_degree":283},{"activity_degree":1,"communication_degree":219,"name":"Farah Binte Musa","person_id":"22","social_degree":1,"total_degree":225},{"activity_degree":1,"communication_degree":200,"name":"Quek Jing Wen","person_id":"21","social_degree":0,"total_degree":204},{"activity_degree":3,"communication_degree":170,"name":"Daniel Foo Wei Ming","person_id":"24","social_degree":1,"total_degree":179},{"activity_degree":1,"communication_degree":103,"name":"Jacqueline Lee Mei Qi","person_id":"25","social_degree":0,"total_degree":108},{"activity_degree":1,"communication_degree":90,"name":"Arun Raj s/o Manikam","person_id":"9","social_degree":2,"total_degree":99},{"activity_degree":1,"communication_degree":92,"name":"Pravin s/o Kumar","person_id":"8","social_degree":0,"total_degree":96},{"activity_degree":1,"communication_degree":83,"name":"Lee Jun Hao","person_id":"14","social_degree":1,"total_degree":89},{"activity_degree":1,"communication_degree":76,"name":"Goh Ming Xuan","person_id":"10","social_degree":1,"total_degree":82},{"activity_degree":1,"communication_degree":66,"name":"Hari s/o Ananda","person_id":"23","social_degree":1,"total_degree":72},{"activity_degree":1,"communication_degree":62,"name":"Nurul Huda Binte Hassan","person_id":"7","social_degree":1,"total_degree":68},{"activity_degree":2,"communication_degree":37,"name":"Tan Jia Hui","person_id":"5","social_degree":2,"total_degree":47},{"activity_degree":2,"communication_degree":31,"name":"Nur Iman Binte Rosli","person_id":"17","social_degree":3,"total_degree":42},{"activity_degree":2,"communication_degree":28,"name":"Tan Hui Xin","person_id":"16","social_degree":4,"total_degree":41},{"activity_degree":2,"communication_degree":27,"name":"Goh Hui Wen","person_id":"3","social_degree":3,"total_degree":38},{"activity_degree":1,"communication_degree":19,"name":"Ng Sheng Yu","person_id":"6","social_degree":1,"total_degree":32},{"activity_degree":2,"communication_degree":21,"name":"Lim Yi Heng","person_id":"20","social_degree":2,"total_degree":30},{"activity_degree":2,"communication_degree":19,"name":"Ong Zhi Yang","person_id":"12","social_degree":1,"total_degree":26},{"activity_degree":3,"communication_degree":7,"name":"Tan Mei Ling","person_id":"2","social_degree":3,"total_degree":19},{"activity_degree":1,"communication_degree":6,"name":"Jonathan Lee Jun Hao","person_id":"4","social_degree":0,"total_degree":15},{"activity_degree":1,"communication_degree":3,"name":"Chen Mei Qi","person_id":"15","social_degree":0,"total_degree":11},{"activity_degree":2,"communication_degree":2,"name":"Marcus Tan Jian Hao","person_id":"18","social_degree":1,"total_degree":10}]

# Clustering Coefficient [Prerun]
curl -X POST localhost:8056/api/v1/dashboard/clustering-coefficient/refresh

{"message":"Clustering Coefficient refresh started in background"}


# Get Clustering Coefficient
curl localhost:8056/api/v1/dashboard/clustering-coefficient

[{"clustering_coefficient":7,"name":"Arun Raj s/o Manikam","person_id":"9"},{"clustering_coefficient":6,"name":"Tan Jia Hui","person_id":"5"},{"clustering_coefficient":5,"name":"Lim Yi Heng","person_id":"20"},{"clustering_coefficient":2.3333333333333335,"name":"Vikram s/o Anandan","person_id":"19"},{"clustering_coefficient":1.6666666666666667,"name":"Nur Iman Binte Rosli","person_id":"17"},{"clustering_coefficient":1.6666666666666667,"name":"Tan Hui Xin","person_id":"16"},{"clustering_coefficient":1,"name":"Tan Mei Ling","person_id":"2"},{"clustering_coefficient":0.3333333333333333,"name":"Lim Wei Sheng","person_id":"1"},{"clustering_coefficient":0,"name":"Goh Hui Wen","person_id":"3"},{"clustering_coefficient":0,"name":"Jonathan Lee Jun Hao","person_id":"4"},{"clustering_coefficient":0,"name":"Chen Mei Qi","person_id":"15"},{"clustering_coefficient":0,"name":"Ng Sheng Yu","person_id":"6"},{"clustering_coefficient":0,"name":"Chong Li Ting","person_id":"13"},{"clustering_coefficient":0,"name":"Marcus Tan Jian Hao","person_id":"18"},{"clustering_coefficient":0,"name":"Goh Ming Xuan","person_id":"10"},{"clustering_coefficient":0,"name":"Jacqueline Lee Mei Qi","person_id":"25"},{"clustering_coefficient":0,"name":"Nurul Huda Binte Hassan","person_id":"7"},{"clustering_coefficient":0,"name":"Pravin s/o Kumar","person_id":"8"},{"clustering_coefficient":0,"name":"Sim Mei Xuan","person_id":"11"},{"clustering_coefficient":0,"name":"Quek Jing Wen","person_id":"21"},{"clustering_coefficient":0,"name":"Farah Binte Musa","person_id":"22"},{"clustering_coefficient":0,"name":"Ong Zhi Yang","person_id":"12"},{"clustering_coefficient":0,"name":"Hari s/o Ananda","person_id":"23"},{"clustering_coefficient":0,"name":"Lee Jun Hao","person_id":"14"},{"clustering_coefficient":0,"name":"Daniel Foo Wei Ming","person_id":"24"}]

# Dashboard Top Influencers
{{API_SERVER}}/api/v1/dashboard/top-influencers?limit=3

[
    {
        "connections": 995,
        "id": "13",
        "name": "Chong Li Ting"
    },
    {
        "connections": 644,
        "id": "1",
        "name": "Lim Wei Sheng"
    },
    {
        "connections": 441,
        "id": "11",
        "name": "Sim Mei Xuan"
    }
]


# Dashboard Top Places Visited
{{API_SERVER}} /api/v1/dashboard/top-visited-places?limit=10

[
    {
        "id": "24",
        "name": "MARINE CRESCENT VILLE",
        "type": "building",
        "visits": 3
    },
    {
        "id": "175",
        "name": "MARINE BLUE",
        "type": "building",
        "visits": 2
    },
    {
        "id": "59",
        "name": "MARINE DRIVE VIEW",
        "type": "building",
        "visits": 2
    },
    {
        "id": "185",
        "name": "IMALL",
        "type": "building",
        "visits": 2
    },
    {
        "id": "97",
        "name": "MARINE CRESCENT GARDENS",
        "type": "building",
        "visits": 1
    },
    {
        "id": "42",
        "name": "MARINE TERRACE HAVEN",
        "type": "building",
        "visits": 1
    },
    {
        "id": "19",
        "name": "MARINE TERRACE BREEZE",
        "type": "building",
        "visits": 1
    },
    {
        "id": "25",
        "name": "MARINE CRESCENT VILLE",
        "type": "building",
        "visits": 1
    },
    {
        "id": "33",
        "name": "MARINE CRESCENT GARDENS",
        "type": "building",
        "visits": 1
    },
    {
        "id": "10",
        "name": "MARINE TERRACE BREEZE",
        "type": "building",
        "visits": 1
    }
]

[{"connections":644,"id":"1","name":"Lim Wei Sheng","recent_activity":[{"vertex_id":"1","vertex_label":"place","vertex_properties":{"Building_ID":24,"Level":5,"Remarks":"Residential","Unit_Number":"111","pg_id":"1"}},{"vertex_id":"21","vertex_label":"place","vertex_properties":{"Building_ID":185,"Level":2,"Unit_Number":"55","pg_id":"21"}},{"vertex_id":"8613808062888","vertex_label":"mobile_device","vertex_properties":{"Telephone":"8613808062888","pg_id":"8613808062888","type":"mobile_device"}},{"vertex_id":"8613808062888","vertex_label":"mobile_device","vertex_properties":{"Telephone":"8613808062888","pg_id":"8613808062888","type":"mobile_device"}},{"vertex_id":"8613808062888","vertex_label":"mobile_device","vertex_properties":{"Telephone":"8613808062888","pg_id":"8613808062888","type":"mobile_device"}}],"risk_score":{"Scale":1,"UnscaledValue":10}},{"connections":283,"id":"19","name":"Vikram s/o Anandan","recent_activity":[{"vertex_id":"21","vertex_label":"place","vertex_properties":{"Building_ID":185,"Level":2,"Unit_Number":"55","pg_id":"21"}},{"vertex_id":"92958771","vertex_label":"mobile_device","vertex_properties":{"Telephone":"92958771","pg_id":"92958771","type":"mobile_device"}},{"vertex_id":"98160609","vertex_label":"mobile_device","vertex_properties":{"Telephone":"98160609","pg_id":"98160609","type":"mobile_device"}},{"vertex_id":"19","vertex_label":"person","vertex_properties":{"Gender":"Male","ID No":"S2112334W","IMEI":"728461938271650","IMSI":"525012983746521","Name":"Vikram s/o Anandan","Nationality":"Singaporean","Passport Number":"K83726154","Race":"Indian","Telephone":"88755500","pg_id":"19"}},{"vertex_id":"19","vertex_label":"person","vertex_properties":{"Gender":"Male","ID No":"S2112334W","IMEI":"728461938271650","IMSI":"525012983746521","Name":"Vikram s/o Anandan","Nationality":"Singaporean","Passport Number":"K83726154","Race":"Indian","Telephone":"88755500","pg_id":"19"}}],"risk_score":{"Scale":1,"UnscaledValue":10}},{"connections":995,"id":"13","name":"Chong Li Ting","recent_activity":[{"vertex_id":"88741333","vertex_label":"mobile_device","vertex_properties":{"Telephone":"88741333","pg_id":"88741333","type":"mobile_device"}},{"vertex_id":"88741333","vertex_label":"mobile_device","vertex_properties":{"Telephone":"88741333","pg_id":"88741333","type":"mobile_device"}},{"vertex_id":"88741333","vertex_label":"mobile_device","vertex_properties":{"Telephone":"88741333","pg_id":"88741333","type":"mobile_device"}},{"vertex_id":"88741333","vertex_label":"mobile_device","vertex_properties":{"Telephone":"88741333","pg_id":"88741333","type":"mobile_device"}},{"vertex_id":"88741333","vertex_label":"mobile_device","vertex_properties":{"Telephone":"88741333","pg_id":"88741333","type":"mobile_device"}}],"risk_score":{"Scale":1,"UnscaledValue":10}},{"connections":108,"id":"25","name":"Jacqueline Lee Mei Qi","recent_activity":[{"vertex_id":"31381211","vertex_label":"mobile_device","vertex_properties":{"Telephone":"31381211","pg_id":"31381211","type":"mobile_device"}},{"vertex_id":"91174177","vertex_label":"mobile_device","vertex_properties":{"Telephone":"91174177","pg_id":"91174177","type":"mobile_device"}},{"vertex_id":"91174177","vertex_label":"mobile_device","vertex_properties":{"Telephone":"91174177","pg_id":"91174177","type":"mobile_device"}},{"vertex_id":"91174177","vertex_label":"mobile_device","vertex_properties":{"Telephone":"91174177","pg_id":"91174177","type":"mobile_device"}},{"vertex_id":"91174177","vertex_label":"mobile_device","vertex_properties":{"Telephone":"91174177","pg_id":"91174177","type":"mobile_device"}}],"risk_score":{"Scale":1,"UnscaledValue":10}},{"connections":441,"id":"11","name":"Sim Mei Xuan","recent_activity":[{"vertex_id":"10","vertex_label":"place","vertex_properties":{"Building_ID":59,"Level":2,"Unit_Number":"33","pg_id":"10"}},{"vertex_id":"92464366","vertex_label":"mobile_device","vertex_properties":{"Telephone":"92464366","pg_id":"92464366","type":"mobile_device"}},{"vertex_id":"92464366","vertex_label":"mobile_device","vertex_properties":{"Telephone":"92464366","pg_id":"92464366","type":"mobile_device"}},{"vertex_id":"92464366","vertex_label":"mobile_device","vertex_properties":{"Telephone":"92464366","pg_id":"92464366","type":"mobile_device"}},{"vertex_id":"92464366","vertex_label":"mobile_device","vertex_properties":{"Telephone":"92464366","pg_id":"92464366","type":"mobile_device"}}],"risk_score":{"Scale":1,"UnscaledValue":10}},{"connections":204,"id":"21","name":"Quek Jing Wen","recent_activity":[{"vertex_id":"86944390","vertex_label":"mobile_device","vertex_properties":{"Telephone":"86944390","pg_id":"86944390","type":"mobile_device"}},{"vertex_id":"86944390","vertex_label":"mobile_device","vertex_properties":{"Telephone":"86944390","pg_id":"86944390","type":"mobile_device"}},{"vertex_id":"86944390","vertex_label":"mobile_device","vertex_properties":{"Telephone":"86944390","pg_id":"86944390","type":"mobile_device"}},{"vertex_id":"86944390","vertex_label":"mobile_device","vertex_properties":{"Telephone":"86944390","pg_id":"86944390","type":"mobile_device"}},{"vertex_id":"86944390","vertex_label":"mobile_device","vertex_properties":{"Telephone":"86944390","pg_id":"86944390","type":"mobile_device"}}],"risk_score":{"Scale":1,"UnscaledValue":10}},{"connections":225,"id":"22","name":"Farah Binte Musa","recent_activity":[{"vertex_id":"91799477","vertex_label":"mobile_device","vertex_properties":{"Telephone":"91799477","pg_id":"91799477","type":"mobile_device"}},{"vertex_id":"91799477","vertex_label":"mobile_device","vertex_properties":{"Telephone":"91799477","pg_id":"91799477","type":"mobile_device"}},{"vertex_id":"91161588","vertex_label":"mobile_device","vertex_properties":{"Telephone":"91161588","pg_id":"91161588","type":"mobile_device"}},{"vertex_id":"91161588","vertex_label":"mobile_device","vertex_properties":{"Telephone":"91161588","pg_id":"91161588","type":"mobile_device"}},{"vertex_id":"89521100","vertex_label":"mobile_device","vertex_properties":{"Telephone":"89521100","pg_id":"89521100","type":"mobile_device"}}],"risk_score":{"Scale":1,"UnscaledValue":10}},{"connections":179,"id":"24","name":"Daniel Foo Wei Ming","recent_activity":[{"vertex_id":"17","vertex_label":"place","vertex_properties":{"Building_ID":10,"Level":6,"Unit_Number":"65","pg_id":"17"}},{"vertex_id":"13","vertex_label":"place","vertex_properties":{"Building_ID":97,"Level":7,"Unit_Number":"90","pg_id":"13"}},{"vertex_id":"86127733","vertex_label":"mobile_device","vertex_properties":{"Telephone":"86127733","pg_id":"86127733","type":"mobile_device"}},{"vertex_id":"86127733","vertex_label":"mobile_device","vertex_properties":{"Telephone":"86127733","pg_id":"86127733","type":"mobile_device"}},{"vertex_id":"98566766","vertex_label":"mobile_device","vertex_properties":{"Telephone":"98566766","pg_id":"98566766","type":"mobile_device"}}],"risk_score":{"Scale":1,"UnscaledValue":10}},{"connections":99,"id":"9","name":"Arun Raj s/o Manikam","recent_activity":[{"vertex_id":"86787777","vertex_label":"mobile_device","vertex_properties":{"Telephone":"86787777","pg_id":"86787777","type":"mobile_device"}},{"vertex_id":"86787777","vertex_label":"mobile_device","vertex_properties":{"Telephone":"86787777","pg_id":"86787777","type":"mobile_device"}},{"vertex_id":"86787777","vertex_label":"mobile_device","vertex_properties":{"Telephone":"86787777","pg_id":"86787777","type":"mobile_device"}},{"vertex_id":"86787777","vertex_label":"mobile_device","vertex_properties":{"Telephone":"86787777","pg_id":"86787777","type":"mobile_device"}},{"vertex_id":"67360151","vertex_label":"business_service","vertex_properties":{"Telephone":"67360151","pg_id":"67360151","type":"business_service"}}],"risk_score":{"Scale":2,"UnscaledValue":99}},{"connections":96,"id":"8","name":"Pravin s/o Kumar","recent_activity":[{"vertex_id":"60401990","vertex_label":"business_service","vertex_properties":{"Telephone":"60401990","pg_id":"60401990","type":"business_service"}},{"vertex_id":"60401990","vertex_label":"business_service","vertex_properties":{"Telephone":"60401990","pg_id":"60401990","type":"business_service"}},{"vertex_id":"60401990","vertex_label":"business_service","vertex_properties":{"Telephone":"60401990","pg_id":"60401990","type":"business_service"}},{"vertex_id":"60401990","vertex_label":"business_service","vertex_properties":{"Telephone":"60401990","pg_id":"60401990","type":"business_service"}},{"vertex_id":"60401990","vertex_label":"business_service","vertex_properties":{"Telephone":"60401990","pg_id":"60401990","type":"business_service"}}],"risk_score":{"Scale":2,"UnscaledValue":96}}]

