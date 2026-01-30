import psycopg2
from gremlin_python.driver import client, serializer
import os
from dotenv import load_dotenv
import sys
import time 

# Load environment variables
load_dotenv()

# --- 1. CONFIGURATION ---
PG_HOST = os.getenv("DB_HOST", "127.0.0.1")
PG_NAME = os.getenv("DB_NAME", "link_analysis")
PG_USER = os.getenv("DB_USER", "postgres")
PG_PASS = os.getenv("DB_PASS", "mysecretpassword")
PG_PORT = os.getenv("DB_PORT", "15432")

JANUSGRAPH_URL = os.getenv("JANUSGRAPH_URL", 'ws://localhost:8182/gremlin') 
BATCH_SIZE = 70
CDR_CHUNKS = 10 

# --- GLOBAL CONNECTION VARIABLE ---
JANUS_CLIENT = None 

# --- 2. CONNECTION AND HELPER FUNCTIONS ---

def get_pg_connection():
    """Establishes and returns a connection to PostgreSQL."""
    try:
        conn = psycopg2.connect(host=PG_HOST, database=PG_NAME, user=PG_USER, 
                                password=PG_PASS, port=PG_PORT)
        print("PostgreSQL connection successful.")
        return conn
    except Exception as e:
        print(f"Error connecting to PostgreSQL: {e}")
        return None

def get_janusgraph_client():
    """Establishes and returns a Gremlin client connection, setting the global variable."""
    global JANUS_CLIENT
    try:
        client_conn = client.Client(JANUSGRAPH_URL, 'g', 
                                    message_serializer=serializer.GraphSONSerializersV3d0())
        JANUS_CLIENT = client_conn
        print("JanusGraph connection successful.")
        return client_conn
    except Exception as e:
        print(f"Error connecting to JanusGraph: {e}")
        return None

def to_safe_quoted_string(val):
    """
    Converts a Python value (potentially None) into a single-quoted, 
    Gremlin-safe string literal for use in raw Gremlin scripts.
    
    Returns '...' or '' for None.
    """
    if val is None:
        return "''" # Gremlin empty string
    
    val_str = str(val)
    # Replace single quote (') with escaped single quote (\')
    safe_val = val_str.replace("'", "\\'") 
    
    # Wrap the safe string in external single quotes
    return f"'{safe_val}'" 

def classify_destination(dest_no):
    """
    Classifies a destination number string into a specific vertex label 
    if it is not a known Person.
    
    Returns 'mobile_device' or 'business_service'.
    """
    if dest_no is None:
        return "mobile_device" # Default to mobile if completely unknown
        
    dest_str = str(dest_no).strip()
    
    # Rule 1: Standard 8-digit numbers (Singapore-specific heuristics)
    if len(dest_str) == 8:
        if dest_str.startswith(('8', '9')):
            # Typical Singapore mobile number prefix
            return "mobile_device"
        elif dest_str.startswith('6'):
            # Typical Singapore landline/corporate number prefix
            return "business_service"
            
    # Rule 2: Short codes, service numbers, or named entities
    elif dest_str.startswith('1800') or len(dest_str) <= 5 or dest_str.isalpha():
        # Covers 1800, short codes (like 631), or named entities (DBS, StarHub)
        return "business_service"

    # Default for all others (international, unconventional formats)
    return "mobile_device"

def get_existing_person_telephones():
    """Fetches a set of all 'Telephone' property values from 'person' vertices."""
    global JANUS_CLIENT
    print("\n--- Pre-fetching existing Person Telephone numbers from graph ---")
    
    # Gremlin to get all 'Telephone' properties from 'person' vertices
    gremlin_script = "g.V().hasLabel('person').values('Telephone').dedup().toList()"
    
    try:
        # Submit the query and wait for results
        result_list = JANUS_CLIENT.submit(gremlin_script).all().result()
        
        # Convert the list of results (strings/numbers) to a set of strings for fast lookup
        phone_set = {str(phone).strip() for phone in result_list if phone is not None}
        print(f"    Found {len(phone_set)} unique Person Telephone numbers.")
        return phone_set
        
    except Exception as e:
        print(f"Error fetching existing person telephone numbers: {e}")
        return set() # Return empty set on failure


# --- 3. CORE LOADING FUNCTIONS ---
def execute_gremlin_batch(scripts):
    """
    Executes a batch of Gremlin scripts with connection and timeout retry logic.
    """
    global JANUS_CLIENT
    if not scripts:
        return True

    MAX_RETRIES = 3
    retry_count = 0
    success = False

    while retry_count < MAX_RETRIES and not success:
        try:
            retry_count = retry_count+1
            print(f"--- Executing Gremlin Attempt #{retry_count}/{MAX_RETRIES} ---")
            # Attempt to execute the batch
            JANUS_CLIENT.submit('; '.join(scripts)).all().result()
            success = True
            return True
        except Exception as e:
            error_message = str(e)
            
            # --- MODIFIED CHECK HERE ---
            # Check for connection-related errors OR TIMEOUTS
            if JANUS_CLIENT is None or \
               "Connection was already closed" in error_message or \
               "Cannot write to closing transport" in error_message or \
               "timeout" in error_message.lower(): # <-- CATCHES TIMEOUTS
                
                retry_count += 1
                # Use a more descriptive retry message
                print(f"\n[RETRY {retry_count}/{MAX_RETRIES}] Connection or Timeout error detected. Re-opening connection and retrying batch...")
                
                if retry_count < MAX_RETRIES:
                    time.sleep(5) # Wait 5 seconds before retrying
                
                # Safely close and re-establish connection
                try:
                    if JANUS_CLIENT:
                        JANUS_CLIENT.close()
                except:
                    pass
                
                if get_janusgraph_client() is None:
                    print("CRITICAL: Failed to re-establish JanusGraph connection. Aborting.")
                    return False
            else:
                # This block handles logical errors (like Gremlin 597) which should not be retried.
                print(f"Non-recoverable Error executing Gremlin batch: {e}")
                print("[Retrying]")
                #return False

    if not success:
        print(f"Failed to execute batch after {MAX_RETRIES} attempts. Aborting batch.")
        return False
    
    return True

# Create Entities
# pg_conn, "Place", "place", "ID", ['ID', 'Name', 'Latitude', 'Longitude']
# Create a vertex called "place" with unique id = "ID", properties ["ID", "Name", ..]
def load_vertices(pg_conn, table_name, vertex_label, unique_key_column, property_columns):
    """
    Loads vertices from a PostgreSQL table using stable raw Gremlin strings.
    """
    print(f"\n[LOAD VERTICES] Loading {vertex_label} Vertices from {table_name}")
    
    cursor = pg_conn.cursor()
    cursor.execute(f'SELECT * FROM "{table_name}";')
    rows = cursor.fetchall()
    col_names = [desc[0] for desc in cursor.description]
    
    gremlin_scripts = []
    
    for row in rows:
        row_data = dict(zip(col_names, row))
        
        # 1. Prepare unique ID: Must be string-converted and quotes must be escaped.
        # Assuming unique_key_column is NOT None for primary key data.
        unique_id_raw = str(row_data[unique_key_column]) 
        safe_unique_id = unique_id_raw.replace("'", "\\'") 
        
        # Coalesce (Get-or-Create) Logic
        traversal_string = (
            # Use safe_unique_id for has() lookup and property value
            f"g.V().has('{vertex_label}', 'pg_id', '{safe_unique_id}').fold().coalesce("
            f"unfold(), "
            f"addV('{vertex_label}').property('pg_id', '{safe_unique_id}')"
        )
        
        # Add Properties Dynamically
        for col_def in property_columns:
            # Handle aliasing: col_def can be "col_name" or ("col_name", "prop_name")
            if isinstance(col_def, (list, tuple)):
                db_col = col_def[0]
                prop_name = col_def[1]
            else:
                db_col = col_def
                prop_name = col_def

            # Case-insensitive lookup
            found_key = None
            if db_col in row_data:
                found_key = db_col
            else:
                # Fallback: search case-insensitively
                db_col_lower = db_col.lower()
                for k in row_data.keys():
                    if k.lower() == db_col_lower:
                        found_key = k
                        break
            
            if db_col != unique_key_column and found_key:
                value = row_data[found_key]
                
                if value is None:
                    continue # Skip property if value is None
                
                safe_value_str = None
                
                if isinstance(value, (int, float, bool)):
                    # Numeric and boolean values are passed directly (unquoted)
                    safe_value_str = str(value) 
                else:
                    # String values are quoted and internal quotes are escaped using helper
                    safe_value_str = to_safe_quoted_string(value)
                
                traversal_string += f".property('{prop_name}', {safe_value_str})" 
        
        traversal_string += ").iterate()" 
        
        gremlin_scripts.append(traversal_string)
        
        if len(gremlin_scripts) >= BATCH_SIZE:
            execute_gremlin_batch(gremlin_scripts)
            gremlin_scripts = []
            
    execute_gremlin_batch(gremlin_scripts)
    print(f"Successfully loaded {len(rows)} {vertex_label} vertices.")
    cursor.close()

def load_place_vertices(pg_conn):
    """
    Loads Place vertices with a synthesized 'Name' property (Unit {Level}-{Unit}).
    """
    print(f"\n[LOAD VERTICES] Loading place Vertices from Place (Custom)")
    
    cursor = pg_conn.cursor()
    # Fetch columns needed to construct the name
    cursor.execute('SELECT "ID", "Building_ID", "Level", "Unit_Number", "Remarks" FROM "Place";')
    rows = cursor.fetchall()
    
    gremlin_scripts = []
    
    for row in rows:
        # Unpack
        p_id, b_id, level, unit, remarks = row
        
        # Synthesize Name
        # Check for None values
        level_str = str(level) if level is not None else "?"
        unit_str = str(unit) if unit else "?"
        
        synthesized_name = f"Unit {level_str}-{unit_str}"
        
        safe_id = str(p_id).replace("'", "\\'")
        safe_name = to_safe_quoted_string(synthesized_name)
        safe_remarks = to_safe_quoted_string(remarks)
        safe_b_id = str(b_id) if b_id else "null"
        safe_level = str(level) if level is not None else "null"
        safe_unit = to_safe_quoted_string(unit)
        
        traversal = (
            f"g.V().has('place', 'pg_id', '{safe_id}').fold().coalesce("
            f"unfold(), "
            f"addV('place').property('pg_id', '{safe_id}')"
            f".property('Name', {safe_name})"
            f".property('Level', {safe_level})"
            f".property('Unit_Number', {safe_unit})"
            f".property('Building_ID', {safe_b_id})"
            f".property('Remarks', {safe_remarks})"
            f")"
            f".iterate()"
        )
        
        gremlin_scripts.append(traversal)
        
        if len(gremlin_scripts) >= BATCH_SIZE:
            execute_gremlin_batch(gremlin_scripts)
            gremlin_scripts = []
            
    execute_gremlin_batch(gremlin_scripts)
    print(f"Successfully loaded {len(rows)} place vertices with synthesized names.")
    cursor.close()

# Create Simple Edges
# load_edges(pg_conn, "HAS_MSISDN", "Person-MSISDN", "Person_ID", "person", "MSISDN_ID", "msisdn")
# from vertex person to msisdn
def load_edges(pg_conn, edge_label, edge_table, from_col, from_label, to_col, to_label):
    """
    Loads simple edges from a junction table using stable raw Gremlin strings.
    """
    print(f"\n[LOAD EDGES] Loading {edge_label} Edges from {edge_table}")
    
    cursor = pg_conn.cursor()
    cursor.execute(f'SELECT "{from_col}", "{to_col}" FROM "{edge_table}" WHERE "{from_col}" IS NOT NULL AND "{to_col}" IS NOT NULL;')
    rows = cursor.fetchall()

    gremlin_scripts = []

    for from_id, to_id in rows:
        # 1. Prepare Lookup IDs: Must be string-converted and quotes must be escaped.
        from_id_str = str(from_id).replace("'", "\\'")
        to_id_str = str(to_id).replace("'", "\\'")
        
        traversal_string = (
            # Use escaped IDs in the has() lookups
            f"g.V().has('{from_label}', 'pg_id', '{from_id_str}').as('outV')"
            f".V().has('{to_label}', 'pg_id', '{to_id_str}').as('inV')"
            f".coalesce("
                f"outE('{edge_label}').where(__.inV().is('inV')).fold().unfold(),"
                f"addE('{edge_label}').from('outV').to('inV')"
            f")"
            f".iterate()" 
        )
        
        
        gremlin_scripts.append(traversal_string)

        if len(gremlin_scripts) >= BATCH_SIZE:
            execute_gremlin_batch(gremlin_scripts)
            gremlin_scripts = []

    execute_gremlin_batch(gremlin_scripts)
    print(f"Successfully loaded {len(rows)} {edge_label} edges.")
    cursor.close()


def load_person_relationship_bridge(pg_conn):
    """Creates a vertex for the relationship instance and links it to people and rules."""
    TABLE_NAME = "Person-Relationship" 
    
    # We select all relevant columns including dates and remarks
    sql_query = f'SELECT "ID", "From_Person_ID", "To_Person_ID", "Relationship_Pair_ID", "Start_Date", "End_Date", "Remarks" FROM "{TABLE_NAME}";'
    
    cursor = pg_conn.cursor()
    cursor.execute(sql_query)
    rows = cursor.fetchall()

    gremlin_scripts = []
    
    for rel_id, from_id, to_id, pair_id, start_date, end_date, remarks in rows:
        # We create the Bridge vertex with all its metadata properties
        # Then we link it to the People and the Rule
        traversal = (
            f"g.addV('person_relationship')"
            f".property('pg_id', '{rel_id}')"
            f".property('start_date', '{start_date}')"
            f".property('end_date', '{end_date}')"
            f".property('remarks', '{remarks}')"
            f".as('bridge')"
            f".V().has('person', 'pg_id', '{from_id}').addE('HAS_RELATIONSHIP').to('bridge')"
            f".V().has('person', 'pg_id', '{to_id}').addE('IS_TARGET_OF').from('bridge')"
            f".V().has('relationship_pair', 'pg_id', '{pair_id}').addE('FOLLOWS_RULE').from('bridge')"
            f".iterate()"
        )
        gremlin_scripts.append(traversal)
        
        if len(gremlin_scripts) >= BATCH_SIZE:
            execute_gremlin_batch(gremlin_scripts)
            gremlin_scripts = []
            
    execute_gremlin_batch(gremlin_scripts)
    cursor.close()
    print(f"Successfully loaded {len(rows)} relationship bridges.")

'''
# Complicated Relation ship
def load_person_relationship_edges(pg_conn):
    """Loads the bidirectional Person-Person edges with the Relationship Pair ID as a property."""
    EDGE_LABEL = "KNOWS" 
    TABLE_NAME = "Person-Relationship" 
    
    print(f"\n[LOAD PERSON-RELATIONSHIP] Loading {EDGE_LABEL} Edges from {TABLE_NAME} (with properties) ---")

    sql_query = f'SELECT "From_Person_ID", "To_Person_ID", "Relationship_Pair_ID" FROM "{TABLE_NAME}";'
    
    cursor = pg_conn.cursor()
    cursor.execute(sql_query)
    rows = cursor.fetchall()

    gremlin_scripts = []
    
    for from_id, to_id, pair_id in rows:
        # 1. Prepare Lookup IDs: Must be string-converted and quotes must be escaped.
        from_id_str = str(from_id).replace("'", "\\'")
        to_id_str = str(to_id).replace("'", "\\'")
        
        # 2. Prepare Property Value: Must be quoted string
        safe_pair_id_gremlin = to_safe_quoted_string(pair_id)

        traversal_string = (
            # Use escaped IDs in the has() lookups
            f"g.V().has('person', 'pg_id', '{from_id_str}').as('outV')"
            f".V().has('person', 'pg_id', '{to_id_str}').as('inV')"
            f".addE('{EDGE_LABEL}')"
            f".from('outV').to('inV')"
            f".property('pair_id', {safe_pair_id_gremlin})"
            f".iterate()" 
        )

        #print(f"traversl={traversal_string}")
        
        gremlin_scripts.append(traversal_string)
        
        if len(gremlin_scripts) >= BATCH_SIZE:
            execute_gremlin_batch(gremlin_scripts)
            gremlin_scripts = []
            
    execute_gremlin_batch(gremlin_scripts)
    print(f"Successfully loaded {len(rows)} {EDGE_LABEL} edges with properties.")
    cursor.close()
'''
# Parameters
#    pg_conn, 
#    table_name="Person-Place", 
#    edge_label="VISITED", 
#    from_col_name="Person_ID", 
#    from_label="person", 
#    to_col_name="Place_ID", 
#    to_label="place", 
#    edge_property_columns=["Type", "Description", "Start_Date", "End_Date"]

# --- NEW FUNCTION FOR EDGES WITH PROPERTIES (VISITED, OWNS_VEHICLE) ---
def load_property_edges(pg_conn, table_name, edge_label, from_col_name, from_label, to_col_name, to_label, edge_property_columns):
    """
    Loads edges (like VISITED or OWNS_VEHICLE) that have properties from a junction table.
    
    The function uses from_col_name and to_col_name to fetch the IDs from the table
    and creates the edge between vertices found by their pg_id.
    """
    print(f"\n--- Loading {edge_label} Edges from {table_name} (with properties) ---")

    # Construct the SELECT query
    columns_to_select = [f'"{from_col_name}"', f'"{to_col_name}"', *[f'"{col}"' for col in edge_property_columns]]
    sql_query = f'SELECT {", ".join(columns_to_select)} FROM "{table_name}";'
    
    cursor = pg_conn.cursor()
    cursor.execute(sql_query)
    rows = cursor.fetchall()
    
    # Column names in the order of fetchall()
    col_names = [from_col_name, to_col_name, *edge_property_columns]
    
    gremlin_scripts = []
    
    for row in rows:
        row_data = dict(zip(col_names, row))
        
        # 1. Prepare Lookup IDs: Must be string-converted and quotes must be escaped.
        # Note: Person ID columns can be "Person_ID" or "Person ID" depending on table
        from_id_str = str(row_data[from_col_name]).replace("'", "\\'")
        to_id_str = str(row_data[to_col_name]).replace("'", "\\'")

        # Traversal: Find OutV and InV, then add the edge
        traversal_string = (
            # 1. Find the OutV 
            f"g.V().has('{from_label}', 'pg_id', '{from_id_str}').as('outV')"
            # 2. Find the InV 
            f".V().has('{to_label}', 'pg_id', '{to_id_str}').as('inV')"
            
            # 3. Add the Edge
            f".addE('{edge_label}')"
            f".from('outV').to('inV')"
        )
        
        # 4. Add Properties Dynamically
        for prop_col in edge_property_columns:
            value = row_data[prop_col]
            if value is None:
                continue
                
            safe_value_str = None
            
            if isinstance(value, (int, float, bool)):
                safe_value_str = str(value) 
            else:
                safe_value_str = to_safe_quoted_string(value)
            
            traversal_string += f".property('{prop_col}', {safe_value_str})" 
        
        traversal_string += ".iterate()"

       # print(f"traversal={traversal_string}")
        
        gremlin_scripts.append(traversal_string)
        
        if len(gremlin_scripts) >= BATCH_SIZE:
            execute_gremlin_batch(gremlin_scripts)
            gremlin_scripts = []
            
    execute_gremlin_batch(gremlin_scripts)
    print(f"Successfully loaded {len(rows)} {edge_label} edges with properties.")
    cursor.close()

# --------------------------------------------------------------------------

def time_string_to_seconds(time_str):
    """
    Converts a time string (e.g., '0:01:00' or '1:30') into total seconds (an integer).
    Handles potential None, empty string, or non-standard formats gracefully.
    """
    if not time_str:
        return 0
    
    try:
        parts = str(time_str).split(':')
        seconds = 0
        if len(parts) == 3: # HH:MM:SS
            seconds = int(parts[0]) * 3600 + int(parts[1]) * 60 + int(parts[2])
        elif len(parts) == 2: # MM:SS
            seconds = int(parts[0]) * 60 + int(parts[1])
        elif len(parts) == 1: # SS (assuming seconds if only one part)
             seconds = int(parts[0])
        return seconds
    except:
        # Fallback if parsing fails 
        return 0

def get_person_phone_map(pg_conn):
    """
    Returns a dictionary mapping Telephone number to Person ID (pg_id).
    """
    cursor = pg_conn.cursor()
    cursor.execute('SELECT "Telephone", "ID" FROM "Person" WHERE "Telephone" IS NOT NULL;')
    rows = cursor.fetchall()
    cursor.close()
    # Create dict, handling potential whitespace
    phone_map = {str(row[0]).strip(): str(row[1]) for row in rows}
    print(f"[CACHE] Loaded {len(phone_map)} Person phone mappings.")
    return phone_map


def load_cdr_edges(pg_conn):
    """
    Loads ALL CDR edges (COMMUNICATED_WITH) from the Calling-Called table.
    
    OPTIMIZED LOGIC: Uses Python dictionary to map Caller Phone -> Person ID.
    This enables looking up the Caller Vertex by 'pg_id' (Indexed) instead of 'Telephone' (Unindexed),
    preventing JanusGraph full table scans and timeouts.
    """
    EDGE_LABEL = "COMMUNICATED_WITH" 
    TABLE_NAME = "Calling-Called" 
    
    print(f"\n[LOAD CALL LOGS] Loading ALL {EDGE_LABEL} CDR Edges from {TABLE_NAME} (Full Load) ---")

    # --- NEW: Get the map of Phone -> ID ---
    person_phone_map = get_person_phone_map(pg_conn)
    # -----------------------------------------------------------

    sql_query = f'SELECT "Sub No", "Destination No.", "Call Direction", "Date of Call", "Ans Time", "Day of Call", "Duration of Call", "IMEI", "IMSI", "Remarks", "Sub Telco" FROM "{TABLE_NAME}";'
    
    total_rows_loaded = 0

    # Use a named cursor for server-side iteration
    with pg_conn.cursor(name=f'cursor_cdr_{int(time.time())}') as cursor:
        cursor.execute(sql_query)

        while True:
            # 1. Determine the starting record number for this batch
            start_record_number = total_rows_loaded + 1 

            # Fetch a batch of records (max BATCH_SIZE at a time)
            current_chunk = cursor.fetchmany(BATCH_SIZE)
            
            if not current_chunk:
                break # No more data

            gremlin_scripts = []
            
            for row in current_chunk:
                # 1. UNPACKING: Match the 11 columns in the SQL query
                (sub_no, dest_no, call_direction, date_of_call, ans_time, day_of_call, 
                 duration_of_call, imei_prop, imsi_prop, remarks_prop, sub_telco_prop) = row
                
                # 2. PREPARE LOOKUP VALUES (Robust check for blank/null/whitespace)
                sub_no_str = str(sub_no).strip() if sub_no is not None else ""
                dest_no_str = str(dest_no).strip() if dest_no is not None else ""
                
                # --- FILTERING ADDITION ---
                # Check against the map key
                if not sub_no_str or not dest_no_str or sub_no_str not in person_phone_map:
                    continue
                # ------------------------------
                
                # Retrieve the Caller ID from the map
                caller_pg_id = person_phone_map[sub_no_str]
                caller_pg_id_safe = str(caller_pg_id).replace("'", "\\'")

                # Destination Number escaping
                dest_no_gremlin = dest_no_str.replace("'", "\\'")
                
                # --- Classification: Determine the fallback entity label ---
                target_label = classify_destination(dest_no_str)
                
                # 3. PREPARE EDGE PROPERTY VALUES
                call_direction_str = to_safe_quoted_string(call_direction)
                date_of_call_str = to_safe_quoted_string(date_of_call)
                ans_time_str = to_safe_quoted_string(ans_time)
                day_of_call_str = to_safe_quoted_string(day_of_call)
                imei_prop_str = to_safe_quoted_string(imei_prop)
                imsi_prop_str = to_safe_quoted_string(imsi_prop)
                remarks_prop_str = to_safe_quoted_string(remarks_prop)
                sub_telco_prop_str = to_safe_quoted_string(sub_telco_prop)
                
                # Convert duration string to seconds (numerical property)
                duration_sec = time_string_to_seconds(duration_of_call) 
                duration_sec_str = str(duration_sec) 

                # 4. Traversal: Find Caller (OutV using ID) and Find/Create Recipient (InV)
                traversal_string = (
                    # 1. Find the Caller (outV) - Uses INDEXED pg_id lookup!
                    f"g.V().has('person', 'pg_id', '{caller_pg_id_safe}').as('outV')" 
                    
                    # 2. Find OR Create the Recipient (inV) using flatMap to preserve 'outV' path history
                    f".flatMap("
                        f"__.V().union("
                            f"__.has('person', 'Telephone', '{dest_no_gremlin}')," 
                            f"__.has('{target_label}', 'Telephone', '{dest_no_gremlin}')" 
                        f").fold().coalesce(unfold(), "
                            f"__.addV('{target_label}')"
                            f".property('Telephone', '{dest_no_gremlin}')"
                            f".property('pg_id', '{dest_no_gremlin}')" 
                            f".property('type', '{target_label}')"
                        f")"
                    f").as('inV')"

                    # 3. Add the COMMUNICATED_WITH edge with all properties
                    f".addE('{EDGE_LABEL}')"
                    f".from('outV').to('inV')"
                    f".property('call_direction', {call_direction_str})"
                    f".property('date_of_call', {date_of_call_str})"
                    f".property('ans_time', {ans_time_str})"
                    f".property('day_of_call', {day_of_call_str})"
                    f".property('duration_sec', {duration_sec_str})"  
                    f".property('imei', {imei_prop_str})"
                    f".property('imsi', {imsi_prop_str})"
                    f".property('remarks', {remarks_prop_str})"
                    f".property('sub_telco', {sub_telco_prop_str})"
                    f".iterate()"
                )
                
                gremlin_scripts.append(traversal_string)
            
            # 2. Update the cumulative counter and calculate end range
            current_batch_size = len(gremlin_scripts)
            total_rows_loaded += current_batch_size
            end_record_number = total_rows_loaded
            
            # 3. Execute the batch and print the range
            if gremlin_scripts:
                print(f"\n[Batch Log] {EDGE_LABEL}: Records {start_record_number} to {end_record_number} STARTED.")
                execute_gremlin_batch(gremlin_scripts)
                print(f"[Batch Log] {EDGE_LABEL}: Records {start_record_number} to {end_record_number} SAVED Successfully.")
                
    print(f"\nSuccessfully processed and loaded {total_rows_loaded} {EDGE_LABEL} edges.")

def clear_janusgraph():
    """Deletes all vertices and edges in the graph using the global client."""
    print("\nWARNING: Clearing ALL existing JanusGraph data...")
    clear_command = "g.V().drop().iterate()"
    try:
        JANUS_CLIENT.submit(clear_command).all().result()
        JANUS_CLIENT.submit("g.V().count()").all().result()
        print("JanusGraph successfully cleared and connection verified.")
    except Exception as e:
        print(f"!!! CRITICAL ERROR: Could not clear or verify JanusGraph connection after clear: {e}")
        raise

# --- 4. MAIN EXECUTION ---
if __name__ == '__main__':
    pg_conn = get_pg_connection()
    
    if get_janusgraph_client() is None:
        sys.exit(1) 
    
    if pg_conn and JANUS_CLIENT:
        
        try:
            # =========================================================
            # Stage 1: Clear JanusGraph
            # =========================================================
            clear_janusgraph()

            # =========================================================
            # STAGE 2: LOAD ALL VERTICES (ENTITIES) FIRST
            # =========================================================
            load_vertices(pg_conn, "Person", "person", "ID", ['ID', 'Name', 'ID No', 'Passport Number','Gender', \
                'Race', 'Nationality', ('Date of Birth', 'date_of_birth'), 'Telephone', 'IMEI', 'IMSI'])
            load_vertices(pg_conn, "MSISDN", "msisdn", "ID", ['ID', 'msisdn', 'Sub_Country'])
            load_vertices(pg_conn, "IMEI", "imei", "ID", ['ID', 'IMEI', 'Type'])
            load_vertices(pg_conn, "Telco", "telco", "ID", ['ID', 'Name', 'Country', 'Type'])
            load_vertices(pg_conn, "IMSI", "imsi", "ID", ['ID', 'IMSI', 'Telco_ID']) # must link to telco

            load_vertices(pg_conn, "Building", "building", "ID", ['ID', 'Unique_ID', ('Building_Name', 'Name'), 'Road_Name', \
                'Block', 'Postal_Code', 'Building_Type'])
            
            # Use custom loader for Place to synthesize Name from Level/Unit
            load_place_vertices(pg_conn)
            
            load_vertices(pg_conn, "Carpark", "carpark", "ID", ['ID', 'Name', 'Carpark_Address']) # must link to building
            load_vertices(pg_conn, "BTS", "bts", "ID", ['ID', 'Service_Provider', 'Cell_ID', 'Address', 'Building_ID',\
                 'Start DateTime', 'End DateTime', 'Remarks']) # must link to building 
            
            load_vertices(pg_conn, "Vehicle", "vehicle", "ID", ['ID', 'Registration_Number', 'UI_OBU_NUMBER', 'Model', 'Color', 'Year_Made', 'Company'])
            load_vertices(pg_conn, "Project", "project", "ID", ['ID', 'Name', 'Status', 'Start_Date', 'End_Date', 'Brief_Details'])
            load_vertices(pg_conn, "Mission", "mission", "ID", ['ID', 'Project_ID', 'Name', 'Status', 'Job_Number', \
                'Start_Date', 'End_Date', 'Description']) # must link to project
        
            load_vertices(pg_conn, "Relationship_Pair", "relationship_pair", "ID",\
                 ['ID', 'Direct_Relationship', 'Inverse_Relationship', 'Remarks'])

            load_vertices(
                pg_conn,
                "Person-Relationship",
                "person-relationship", 
                "ID",
                ["Start_Date", "End_Date", "Remarks"]
            )

            load_vertices(pg_conn, "Dyn List", "dyn_list", "ID", ['ID', ('Type', 'list_type'), 'Parent_ID', 'Value'])

            # =========================================================
            # STAGE 3: LOAD ALL EDGES (RELATIONSHIPS)
            # =========================================================
            
            # IMSI must link to telco
            load_edges(pg_conn, edge_label="ISSUED_BY", edge_table="IMSI", from_col="ID", from_label="imsi", to_col="Telco_ID", to_label="telco")
            
            # Place must link to building
            load_edges(pg_conn, edge_label="LOCATED_AT", edge_table="Place", from_col="ID", from_label="place", to_col="Building_ID", to_label="building")
            
            # BTS must link to building 
            load_edges(pg_conn, edge_label="BELONGS_TO_BUILDING", edge_table="BTS", from_col="ID", from_label="bts", to_col="Building_ID", to_label="building") 

            # Carpark must link to building
            load_edges(pg_conn, edge_label="BELONGS_TO", edge_table="Carpark", from_col="ID", from_label="carpark", to_col="Carpark_Address", to_label="building")

            # Mission must link to project
            load_edges(pg_conn, edge_label="PART_OF", edge_table="Mission", from_col="ID", from_label="mission", to_col="Project_ID", to_label="project")

            # Person must link to MSISDN, IMEI, IMSI
            load_property_edges(
                pg_conn,
                edge_label="HAS_MSISDN",
                table_name="Person-MSISDN",
                from_col_name="Person_ID",
                from_label="person",
                to_col_name="MSISDN_ID",
                to_label="msisdn",
                edge_property_columns=['StartDate', 'EndDate']
            )
            #load_edges(pg_conn, "HAS_MSISDN", "Person-MSISDN", "Person_ID", "person", "MSISDN_ID", "msisdn") #ok
            load_property_edges(
                pg_conn, 
                edge_label="HAS_IMEI",   
                table_name="Person-IMEI", 
                from_col_name="Person_ID", 
                from_label="person", 
                to_col_name="IMEI_ID", 
                to_label="imei", 
                edge_property_columns=['StartDate', 'EndDate']
            )
            #load_edges(pg_conn, "HAS_IMEI", "Person-IMEI", "Person_ID", "person", "IMEI_ID", "imei")  #ok
            load_property_edges(
                pg_conn, 
                edge_label="HAS_IMSI",
                table_name="Person-IMSI",
                from_col_name="Person_ID",
                from_label="person",
                to_col_name="IMSI_ID",
                to_label="imsi",
                edge_property_columns=['StartDate', 'EndDate']
            )
            # load_edges(pg_conn, "HAS_IMSI", "Person-IMSI", "Person_ID", "person", "IMSI_ID", "imsi") #ok
            
            load_property_edges(
                pg_conn, 
                edge_label="ASSOCIATED_TO_IMSI",
                table_name="MSISDN-IMSI",
                from_col_name="MSISDN_ID",
                from_label="msisdn",
                to_col_name="IMSI_ID",
                to_label="imsi",
                edge_property_columns=['StartDate', 'EndDate']
            )
            #load_edges(pg_conn, "ASSOCIATED_TO_IMSI", "MSISDN-IMSI", "MSISDN_ID", "msisdn", "IMSI_ID", "imsi")
            load_property_edges(
                pg_conn, 
                edge_label="ASSOCIATED_TO_IMEI",
                table_name="MSISDN-IMEI",
                from_col_name="MSISDN_ID",
                from_label="msisdn",
                to_col_name="IMEI_ID",
                to_label="imei",
                edge_property_columns=['StartDate', 'EndDate']
            )
            #load_edges(pg_conn, "ASSOCIATED_TO_IMEI", "MSISDN-IMEI", "MSISDN_ID", "msisdn", "IMEI_ID", "imei")
            load_property_edges(
                pg_conn, 
                edge_label="USED",
                table_name="IMSI-IMEI",
                from_col_name="IMSI_ID",
                from_label="imsi",
                to_col_name="IMEI_ID",
                to_label="imei",
                edge_property_columns=['StartDate', 'EndDate']
            )
            #load_edges(pg_conn, "USED", "IMSI-IMEI", "IMSI_ID", "imsi", "IMEI_ID", "imei")
            
            # Person Vists a Place
            load_property_edges(
                pg_conn,
                table_name="Person-Place",
                edge_label="VISITED",
                from_col_name="Person_ID",
                from_label="person",
                to_col_name="Place_ID",
                to_label="place",
                edge_property_columns=["Type", "Description", "Start_Date", "End_Date"]
            )
              
            # Person owns a Vehicle
            load_property_edges(
                pg_conn,
                table_name="Person-Vehicle",
                edge_label="OWNS_VEHICLE",
                from_col_name="Person ID",
                from_label="person",
                to_col_name="Vehicle ID",
                to_label="vehicle",
                edge_property_columns=["Type"]
            ) 

            # Carpark parked at vehicle        
            load_property_edges(
                pg_conn,
                edge_label="PARKED_AT",
                table_name="Carpark-Vehicle",
                from_col_name="Vehicle_ID",
                from_label="vehicle",
                to_col_name="Carpark_ID",
                to_label="carpark",
                edge_property_columns=["Entry_DateTime", "Exit_DateTime"]
            )
            
            # Person works on a Project
            load_edges(
                pg_conn,
                edge_label="WORKS_ON", 
                edge_table="Project-POI", 
                from_col="Persion_ID", 
                from_label="person", 
                to_col="Project_ID", 
                to_label="project"
            )  
            
            # Mission associates to Project POI
            load_edges(
                pg_conn, 
                edge_label="ASSOCIATES", 
                edge_table="Mission-POI", 
                from_col="Mission_ID", 
                from_label="mission", 
                to_col="Project_POI_ID", 
                to_label="project_poi"
            )

            # Relationship-Pair to Dyn List
            #load_edges(pg_conn, "DIRECT_RELATIONSHIP", edge_table="Relationship_Pair", from_col="Direct_Relationship", from_label="relationship_pair", to_col="ID", to_label="dyn_list")
            #load_edges(pg_conn, "INVERSE_RELATIONSHIP", edge_table="Relationship_Pair", from_col="ID", from_label="relationship_pair", to_col="Inverse_Relationship", to_label="dyn_list")    
            
            # Person A $\rightarrow$ Person_Relationship (Row 1) $\rightarrow$ Relationship_Pair (Husband/Wife Rule) $\rightarrow$ Dyn List (Definitions)
            # Link the 'From' person to the relationship instance
            load_edges(
                pg_conn, 
                edge_label="HAS_OUTGOING_REL", 
                edge_table="Person-Relationship", 
                from_col="From_Person_ID",    # Person.ID
                from_label="person", 
                to_col="ID",                  # Person_Relationship.ID
                to_label="person_relationship"
            )

            # Link the relationship instance to the 'To' person
            load_edges(
                pg_conn, 
                edge_label="HAS_INCOMING_REL", 
                edge_table="Person-Relationship", 
                from_col="ID",                  # Person_Relationship.ID
                from_label="person_relationship", 
                to_col="To_Person_ID",          # Person.ID
                to_label="person"
            )

            # Link the relationship instance to the rule
            load_edges(
                pg_conn, 
                edge_label="DEFINED_BY_RULE", 
                edge_table="Person-Relationship", 
                from_col="ID",                  # Person_Relationship.ID
                from_label="person_relationship", 
                to_col="Relationship_Pair_ID",  # Relationship_Pair.ID
                to_label="relationship_pair"
            )

            # Link to the Direct Relationship (e.g., Husband) to Dyn List
            load_edges(
                pg_conn, 
                edge_label="DIRECT_ROLE", 
                edge_table="Relationship_Pair", 
                from_col="ID",                  # Relationship_Pair.ID
                from_label="relationship_pair", 
                to_col="Direct_Relationship",   # Dyn_List.ID
                to_label="dyn_list"
            )

            # Link to the Inverse Relationship (e.g., Wife) to Dyn List
            load_edges(
                pg_conn, 
                edge_label="INVERSE_ROLE", 
                edge_table="Relationship_Pair", 
                from_col="ID",                  # Relationship_Pair.ID
                from_label="relationship_pair", 
                to_col="Inverse_Relationship",  # Dyn_List.ID
                to_label="dyn_list"
            )

            load_person_relationship_bridge(pg_conn)
            #load_person_relationship_edges(pg_conn)

            # CDR (Edge with Properties) 
            load_cdr_edges(pg_conn)

        except Exception as e:
            print(f"An error occurred during ETL: {e}")
        finally:
            pg_conn.close()
            if JANUS_CLIENT:
                JANUS_CLIENT.close()
            print("\nETL process finished. Connections closed.")