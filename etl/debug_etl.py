import psycopg2
import os
from dotenv import load_dotenv

load_dotenv(dotenv_path='c:/projects/link-analysis/etl/.env')

PG_HOST = os.getenv("DB_HOST", "127.0.0.1")
PG_NAME = os.getenv("DB_NAME", "link_analysis")
PG_USER = os.getenv("DB_USER", "postgres")
PG_PASS = os.getenv("DB_PASS", "mysecretpassword")
PG_PORT = os.getenv("DB_PORT", "15432")

def check_columns():
    try:
        conn = psycopg2.connect(host=PG_HOST, database=PG_NAME, user=PG_USER, 
                                password=PG_PASS, port=PG_PORT)
        cursor = conn.cursor()
        cursor.execute('SELECT * FROM "Person" LIMIT 1;')
        col_names = [desc[0] for desc in cursor.description]
        print("Column names in Person table:")
        print(col_names)
        
        # Verify Date of Birth existence
        if "Date of Birth" in col_names:
            print("Found 'Date of Birth'")
        else:
            print("DID NOT FIND 'Date of Birth'")
            
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    check_columns()
