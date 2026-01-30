import os
import asyncio
import nest_asyncio  # <--- Added this
from dotenv import load_dotenv
from gremlin_python.driver import client, serializer

# Apply nest_asyncio to allow the Gremlin driver to use the loop
nest_asyncio.apply()

# Load environment variables
load_dotenv()

# Configuration
JANUSGRAPH_URL = os.getenv("JANUSGRAPH_URL", 'ws://localhost:8182/gremlin')

async def test_connection():
    print("--- Starting JanusGraph Connection Test ---")
    print(f"Target URL: {JANUSGRAPH_URL}")
    
    gremlin_client = None
    try:
        # Initialize Client
        gremlin_client = client.Client(
            JANUSGRAPH_URL, 
            'g', 
            message_serializer=serializer.GraphSONSerializersV3d0()
        )
        
        print("Checking JanusGraph responsiveness...")
        
        # Simple query: count all vertices
        query = "g.V().count().next()"
        
        # In this async script, we can await the result directly
        loop = asyncio.get_event_loop()
        future = gremlin_client.submitAsync(query)
        result_set = await asyncio.wrap_future(future)
        results = await asyncio.wrap_future(result_set.all())
        count = results[0]
        
        print("SUCCESS: Connected to JanusGraph.")
        print(f"Graph Status: Found {count} vertices in the database.")

    except Exception as e:
        print("FAILURE: Could not connect to JanusGraph.")
        print(f"Error Detail: {e}")
        
    finally:
        if gremlin_client:
            print("Closing connection...")
            gremlin_client.close()
            print("Connection closed.")
        print("--- Test Finished ---")

if __name__ == "__main__":
    asyncio.run(test_connection())