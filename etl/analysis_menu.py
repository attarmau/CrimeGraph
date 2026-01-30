import psycopg2
import os
from dotenv import load_dotenv 
load_dotenv()

# --- 1. Database Configuration ---
# *** IMPORTANT: PLEASE VERIFY THESE VALUES ***
# Variables are now loaded from the .env file
DB_HOST = os.getenv("DB_HOST")
DB_NAME = os.getenv("DB_NAME")
DB_USER = os.getenv("DB_USER")
DB_PASS = os.getenv("DB_PASS")
# DB_PORT is read as a string, but psycopg2 handles it fine.
DB_PORT = os.getenv("DB_PORT")

print(f"DB_HOST: {DB_HOST}")
print(f"DB_NAME: {DB_NAME}")
print(f"DB_USER: {DB_USER}")
print(f"DB_PASS: {DB_PASS}")
print(f"DB_PORT: {DB_PORT}")

# --- 2. SQL Query Definitions (NOW EMBEDDED) ---
QUERIES = {
    '1': {
        'name': 'Find People at the Same Place',
        'file': 'finding_peope_at_same_place.sql', # Retained for reference
        'has_param': False,
        'description': 'Identifies pairs of people who have been recorded at the same place, grouped by building.',
        'sql': """
SELECT
    P1."Name" AS Person_A,
    P2."Name" AS Person_B,
    PL."Remarks" AS Place_Type,
    B."Building_Name"
FROM
    "Person-Place" PP1
JOIN
    "Person-Place" PP2 ON PP1."Place_ID" = PP2."Place_ID" AND PP1."Person_ID" < PP2."Person_ID"
JOIN
    "Person" P1 ON PP1."Person_ID" = P1."ID"
JOIN
    "Person" P2 ON PP2."Person_ID" = P2."ID"
JOIN
    "Place" PL ON PP1."Place_ID" = PL."ID"
JOIN
    "Building" B ON PL."Building_ID" = B."ID"
ORDER BY
    B."Building_Name";
"""
    },
    '2': {
        'name': 'Vehicles Movement for a Specific Person',
        'file': 'vehicles_movement_for _person.sql',
        'has_param': True,
        'param_name': 'Person Name',
        'description': 'Tracks the entry and exit of vehicles associated with a specified person across all carparks.',
        'sql': """
SELECT
    P."Name",
    V."Registration_Number",
    C."Name" AS Carpark_Name,
    CV."Entry_DateTime",
    CV."Exit_DateTime"
FROM
    "Person" P
JOIN
    "Person-Vehicle" PV ON P."ID" = PV."Person ID"
JOIN
    "Vehicle" V ON PV."Vehicle ID" = V."ID"
JOIN
    "Carpark-Vehicle" CV ON V."ID" = CV."Vehicle_ID"
JOIN
    "Carpark" C ON CV."Carpark_ID" = C."ID"
WHERE
    P."Name" = 'Lim Wei Sheng'  -- Replace with the person you are interested in
ORDER BY
    CV."Entry_DateTime";
"""
    },
    '3': {
        'name': 'Person to Call Records',
        'file': 'person_to_calls.sql',
        'has_param': True,
        'param_name': 'Person Name',
        'description': 'Retrieves all call detail records (CDR) for MSISDNs linked to a specified person.',
        'sql': """
SELECT
    P."Name",
    M."MSISDN" AS subscriber_number,
    CC."Date of Call",
    CC."Ans Time",
    CC."Duration of Call",
    CC."Destination No.",
    CC."Call Direction"
FROM
    "Person" P
JOIN
    "Person-MSISDN" PM ON P."ID" = PM."Person_ID"
JOIN
    "MSISDN" M ON PM."MSISDN_ID" = M."ID"
JOIN
    "Calling-Called" CC ON M."MSISDN"::VARCHAR = CC."Sub No"::VARCHAR
WHERE
    P."Name" = 'Lim Wei Sheng'  -- Replace with the person you are interested in
ORDER BY
    CC."Date of Call", CC."Ans Time";
"""
    }
}

# --- 3. Core Functions (Remains the same, but safer now) ---

def execute_query(query_key):
    """Connects to PG and executes the selected query."""
    query_data = QUERIES.get(query_key)
    # The 'if not query_data or not query_data['sql']' check will now pass for all queries
    if not query_data or not query_data['sql']: 
        print("Invalid selection or query not loaded.")
        return

    sql_template = query_data['sql']
    final_sql = sql_template
    
    # Handle parameter substitution if required
    if query_data['has_param']:
        param = input(f"Enter the {query_data['param_name']} (e.g., 'Lim Wei Sheng'): ")
        # Substitutes the placeholder name in the SQL with the user's input
        final_sql = sql_template.replace("'Lim Wei Sheng'", f"'{param.strip()}'")
        print(f"Executing query for: {param.strip()}")
    
    conn = None
    try:
        # Establish connection
        conn = psycopg2.connect(
            host=DB_HOST,
            database=DB_NAME,
            user=DB_USER,
            password=DB_PASS,
            port=DB_PORT
        )
        cur = conn.cursor()
        
        # Execute query
        print("-" * 50)
        print(f"Executing: {query_data['name']}")
        print("-" * 50)

        cur.execute(final_sql)
        
        # Fetch results
        results = cur.fetchall()
        column_names = [desc[0] for desc in cur.description]
        
        # Print results
        print("\n✨ Query Results:")
        print("=" * 50)
        
        if not results:
            print("No results found.")
            return

        # Simple table output
        print("| " + " | ".join(column_names) + " |")
        print("|" + "---|" * len(column_names))
        for row in results:
            # Simple formatting for output clarity
            print("| " + " | ".join([str(col).strip() for col in row]) + " |")

        cur.close()

    except psycopg2.OperationalError as e:
        print("\n❌ DATABASE CONNECTION ERROR:")
        print("Please ensure your PostgreSQL Docker container is running and credentials are correct.")
        print(f"Details: {e}")
    except Exception as e:
        print(f"\n❌ An error occurred during query execution: {e}")
    finally:
        if conn:
            conn.close()

# --- 4. Menu Loop ---

def main_menu():
    """Displays the interactive menu."""
    while True:
        print("\n" + "=" * 50)
        print("ANALYTICAL QUERY MENU")
        print("=" * 50)
        
        for key, data in QUERIES.items():
            print(f"[{key}] {data['name']} - {data['description']}")
        
        print("[0] Exit")
        print("-" * 50)
        
        choice = input("Enter your choice (0-3): ").strip()
        
        if choice == '0':
            print("Exiting application. Goodbye!")
            break
        elif choice in QUERIES:
            execute_query(choice)
        else:
            print("Invalid choice. Please enter a number between 0 and 3.")

# --- Initialization ---
if __name__ == "__main__":
    # Removed the failing load_sql_queries() call
    main_menu()