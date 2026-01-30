# Use Case: Complete Investigation Workflow
## Phase 1: Target Identification

Complete overview of person and their network
Network graph visualization with adjustable depth
Degree analysis (1st, 2nd, 3rd degree connections)
Entity timeline showing all activities

## Phase 2: Pattern Analysis

Communication patterns (calls, frequency, top contacts)
Location patterns (visits, frequent locations)
Temporal patterns (peak hours, day distribution)
Association patterns (relationship analysis)
Stalking pattern detection (co-location alerts)
Location patterns (visits, frequent locations)

## Phase 3: Risk Scoring

Multi-factor risk calculation
Comparative analysis against peers
Risk factors breakdown

## Dashboard

Summary statistics
High-risk targets listing
Network overview metrics


<<<<<<< HEAD
The system maintains backward compatibility with your existing endpoints while adding the three-phase investigation workflow.
>>>>>>> a36ca16 (investigation)

## Phase 3: Risk Scoring

Multi-factor risk calculation
Comparative analysis against peers
Risk factors breakdown

## Dashboard

Summary statistics
High-risk targets listing
Network overview metrics


# base functions
Person Connections
Person Calls
Person Parking History
Get All Entities
Get Person by ID
Get Person by Telephone
Get Person IMSI
Get Person IMEI
Get Person MSISDN
Get Person Projects
Get Person Vehicles
Get Person Relationships
Get Person to Person Relationship
Get Location Occupants

=======
# base functions
Person Connections
Person Calls
Person Parking History
Get All Entities
Get Person by ID
Get Person by Telephone
Get Person IMSI
Get Person IMEI
Get Person MSISDN
Get Person Projects
Get Person Vehicles
Get Person Relationships
Get Person to Person Relationship
Get Location Occupants

>>>>>>> 570d768 (link analysis engineering)
# UI Plan
I am constructing a web application to analyze and visualize Complete Investigation Workflow using graph data structures. The application will allow users to explore relationships between individuals and visualize the network structure using interactive graph visualizations [D3js]

Here are my plan, can you advise whether it is a good plan or not and suggest any improvements?

NextJS call the API implemented using golang, Janusgraph, cassandra, elasticsearch
Dashboard 
Investigation Page 
- Get All Person Nodes display on Page. 
- Set the the high risk taker as central node by default?
- Able to click and choose another node as central node?
- Relationship graph should by call log as default?
- Degree should be configurable?
- Centrality should be configurable?
- Other related nodes like telco, project, missions, imei, imsi, msisdn,  should be able to display on the graph?

1. Feedback on Your Investigation Page Plan
High-Risk Central Node
Verdict: Good, but needs nuance.

Improvement: Instead of just "defaulting" to one high-risk node, provide a "Global Risk View" (like a Heatmap or Bubble Chart) first. Once a user clicks a high-risk entity from the dashboard, then transition to the graph with that person as the central node.

Click-to-Recenter
Verdict: Excellent.

Improvement: Implement "Focus Mode." When a new node is selected as the center, use D3.js transitions to smoothly re-calculate the force-directed layout. Avoid "jumping" the camera; it disorients the investigator.

Relationship Graph Defaults (Call Logs)
Verdict: Potentially too narrow.

Improvement: While call logs are vital, an investigator might be looking for financial or spatial links. Use a "Layer Toggle" system. Allow the user to toggle visibility for:

Communication (Calls/SMS)

Infrastructure (IMEI/IMSI/MSISDN)

Assets (Vehicles/Properties)

Degree and Centrality Configuration
Verdict: Essential for performance.

Improvement: Graph "hairballs" occur when degree > 2 for large datasets.

Degree: Limit to 3 by default. Add a "Load more" button on specific nodes to prevent the browser from crashing.

Centrality: Use visual cues. Size the nodes based on Betweenness Centrality (to show "gatekeepers") or Degree Centrality (to show "hubs").

2. Suggested Architectural & UI Improvements
Phase 1: Performance & Data Handling
Server-Side Clustering: If your "Get All Person Nodes" returns 10,000+ nodes, D3.js will lag. Implement server-side clustering or use WebGL-based rendering (like Sigma.js or G6) if you expect massive networks.

GraphQL for the API: Since your data is highly relational, consider using a GraphQL layer (like GQLGen in Golang) over your REST API. It allows the frontend to request only the specific relationships (e.g., just Vehicles and Calls) needed for the current view.

Phase 2: Investigation "Time Machine" (Timeline)
Temporal Filtering: Add a time-slider at the bottom of the graph. As the user slides it, nodes and edges should appear/disappear based on when the "Call" or "Parking Event" occurred. This reveals how a network grew over time.

Phase 3: Enhanced Relationship Analysis
The "Shortest Path" Tool: Add a feature where an investigator selects two nodes, and the system finds the hidden connections between them (e.g., Person A doesn't know Person B, but they both used the same Vehicle or IMEI).

# Architecture

┌─────────────────────────────────────────────────┐
│               Investigation Dashboard           │
│  (Nextjs)                                       │
└─────────────────────────────────────────────────┘
                    │ REST/WebSocket
┌─────────────────────────────────────────────────┐
│           JanusGraph Investigation API          │
│  (Gremlin Server + Custom Extensions + Golang)  │
└─────────────────────────────────────────────────┘
                    │
        ┌─────────────────────┐
        │                     │
        ▼                     ▼
┌──────────────┐    ┌──────────────────┐
│   Cassandra  │    │  Elasticsearch   │
│  (Storage)   │    │   (Indexing)     │
└──────────────┘    └──────────────────┘

## Investigation Service



# Social User case
## Influence Mapping

// Calculate influence scores using PageRank
graph.compute(SparkGraphComputer.class)
  .program(PageRankVertexProgram.build()
    .edges(__(bothE('knows', 'call_log', 'family_member')))
    .iterations(20)
    .create())
  .submit()

// Find top influencers
g.V().hasLabel('person')
  .order().by('pagerank', decr)
  .limit(20)
  .project('name', 'influence_score', 'connections')
  .by('name')
  .by('pagerank')
  .by(bothE().count())

  ## community detection
  // Find tightly-knit groups
graph.compute(SparkGraphComputer.class)
  .program(ConnectedComponent.build().create())
  .submit()

// Analyze communities
g.V().hasLabel('person')
  .group().by('component')
  .unfold()
  .filter(select(values).count(local).is(gt(5)))
  .order().by(select(values).count(local), decr)


  # Safety & Protection Use Case
  ## Stalking Pattern Detection
  // Find people who visit same places as targets
g.V().has('person', 'is_protected', true)
  .as('target')
  .out('visited')
  .hasLabel('place')
  .in('visited')
  .hasLabel('person')
  .where(neq('target'))
  .groupCount()
  .order(local).by(values, decr)
  .unfold()
  .filter(select(values).is(gt(3)))  // Co-located >3 times

=======
  # Fraud Detection & Financial Crimes use case
  ## Money Laundering Rings
  // Detect structuring patterns
g.V().hasLabel('person')
  .match(
    __.as('a').out('owns').hasLabel('vehicle').as('v'),
    __.as('v').in('owns').hasLabel('person').as('b'),
    __.as('a').out('call_log').has('timestamp', withinLast('24h')).as('c'),
    __.as('c').in('call_log').as('b')
  )
  .where('a', neq('b'))
  .select('a', 'b', 'v')
  .by('name')
  .by('name')
  .by('license_plate')

  ## Insurance Fraud Networks
  // Find people involved in multiple accidents
g.V().hasLabel('vehicle')
  .match(
    __.as('v1').in('owns').hasLabel('person').as('p1'),
    __.as('v1').out('involved_in').hasLabel('accident').as('a1'),
    __.as('a1').in('involved_in').hasLabel('vehicle').as('v2'),
    __.as('v2').in('owns').hasLabel('person').as('p2'),
    __.as('p1').both('knows').as('p2')
  )
  .select('p1', 'p2', 'v1', 'v2')
  .by('name')
  .by('name')
  .by('license_plate')
  .by('license_plate')


  # Criminal Investigation & Law Enforcement Use case
  ## Organized Crime Detection

  // Find potential criminal networks
g.V().hasLabel('person')
  .repeat(
    both('knows', 'related_to', 'family_member')
      .simplePath()
  ).times(3)
  .where(
    bothE('call_log')
      .has('duration', gt(300))  // Long calls
      .has('frequency', gt(10))  // Frequent contact
  )
  .groupCount().by('id')
  .order(local).by(values, decr)
  .limit(10)

  ## Co-conspirator Identification
  // Find people who connect to multiple persons of interest
g.V().has('person', 'is_suspect', true)
  .both('knows')
  .groupCount()
  .order(local).by(values, decr)
  .unfold()
  .filter(select(values).is(gt(2)))  // Connects to >2 suspects
  .select(keys)
  .dedup()



  # intelligence Dashboard user case

  // Key metrics for dashboard
Map<String, Object> metrics = new HashMap<>();

// Network size
metrics.put("total_persons", g.V().hasLabel('person').count().next());
metrics.put("total_relationships", g.E().hasLabel('knows', 'family_member').count().next());

// Average degree
metrics.put("avg_connections", 
  g.V().hasLabel('person')
    .bothE('knows', 'family_member')
    .groupCount().by(inV().id())
    .select(values)
    .mean().next());

// Clustering coefficient
metrics.put("avg_clustering", calculateAverageClusteringCoefficient(g));


  #  Location-Based Intelligence
  ## Stalking Pattern Detection
  // Find people who visit same places as targets
g.V().has('person', 'is_protected', true)
  .as('target')
  .out('visited')
  .hasLabel('place')
  .in('visited')
  .hasLabel('person')
  .where(neq('target'))
  .groupCount()
  .order(local).by(values, decr)
  .unfold()
  .filter(select(values).is(gt(3)))  // Co-located >3 times

  # intelligence Dashboard user case

  // Key metrics for dashboard
Map<String, Object> metrics = new HashMap<>();

// Network size
metrics.put("total_persons", g.V().hasLabel('person').count().next());
metrics.put("total_relationships", g.E().hasLabel('knows', 'family_member').count().next());

// Average degree
metrics.put("avg_connections", 
  g.V().hasLabel('person')
    .bothE('knows', 'family_member')
    .groupCount().by(inV().id())
    .select(values)
    .mean().next());

// Clustering coefficient
metrics.put("avg_clustering", calculateAverageClusteringCoefficient(g));

>>>>>>> a36ca16 (investigation)
// Most connected places
metrics.put("top_places", 
  g.V().hasLabel('place')
    .project('place', 'visitors')
    .by('name')
    .by(inE('visited').count())
    .order().by('visitors', decr)
    .limit(10).toList());



# UI Tweaks

## Investigation

Vehicle model should be map to dyn list ? - ok
How about Mobile Number, Imei, imsi, msisdn? - ok
How about Projects + Mission? - ok
How about Calls? - ok
How about relationship? - ok
load node config - ok
how about node size, shape from api?  we will do this next time one by one

## Risk Analysis

# backend tweaks
rate limit on investigation api - ok
auto reconnect on gremlinwebsocket - ok
redis to cache janusgraph result -ok

# Predictive Rules
- Stalking - ok
- Co-conspirator - ok
- Community Groups - ok

# Dashboard
- Top 3 visited building or place. - ok
- Top 3 influencer Person - ok
- Suspect Person - ok

# Settings
- save/edit node config - ok
