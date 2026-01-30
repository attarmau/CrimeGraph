
# when to use influxdb to store cc and centrality

In summary, use InfluxDB when your analysis questions have a "how has it changed over time?" component. For questions about the current state of the graph and its connections, you will primarily query the pre-calculated properties in JanusGraph.


# CC [Prerun]

"Is this person embedded in a tight-knit group?"

# Centrality [Prerun]

Production investigation systems, yes, you absolutely should pre-calculate centrality measures and store them as vertex properties in JanusGraph for almost all standard measures. Real-time calculation during a query is prohibitively slow for all but the simplest metrics

*Centrality Measure	    Pre-calculation Needed?	    Why?	               Typical Method & Complexity
Degree Centrality	    Yes, strongly recommended	Counting edges in real-time (bothE().count()) scales poorly with graph size.	Simple: Count edges once and store as an integer property. Update incrementally.

PageRank	            Yes, mandatory	             Requires iterative computation over the entire graph. Impossible to compute for a single vertex on-demand.	Complex OLAP Job: Run via Spark/GraphComputer. Store result as a float property.

Betweenness Centrality	Yes, mandatory	             The most computationally expensive. Requires analyzing all shortest paths in the entire network.	Very Complex OLAP Job: Run via specialized libraries or Spark. Store as float property.

Closeness Centrality	Yes, mandatory	             Requires computing shortest paths from a vertex to all others. On-demand is infeasible.	Complex OLAP Job: Often run alongside Betweenness. Store as float property.

Eigenvector Centrality	Yes, mandatory	             Like PageRank, requires a global, iterative computation.	Complex OLAP Job: Similar to PageRank. Store as float property.

# CC and centrality

1. Identifying Key Brokers or Coordinators
What it reveals: Individuals with low CC but high degree centrality act as bridges. They connect otherwise separate clusters, controlling information flow—a classic role for organizers or intermediaries.

2. Finding Core Members of Tight-Knit Groups
What it reveals: Individuals with high CC and high degree centrality are embedded in dense, trusted clusters. They are core members of potential cells or teams.

3. Detecting Significant Changes in Network Position (Anomalies)
What it reveals: A sudden drop in a person's CC could mean they are actively reaching out to new, separate groups. A spike in betweenness centrality might indicate they are becoming a critical conduit.

4. Mapping the Influence Landscape
What it reveals: PageRank or Betweenness Centrality identifies the most influential or "important" nodes in the entire network, regardless of group boundaries.

# Shortest Path algo [On-demand]
A route (sequence of vertices/edges) or a distance (number of hops).

"How are A and B connected?"

Default Depth = 4

At Depth 3: You find their courier (1 hop), accountant (2 hops), and a front company (3 hops). The case looks like a simple operation.

At Depth 5: The path continues: front company → offshore law firm (4 hops) → a previously unknown mastermind (5 hops). The entire understanding of the network changes.


# Graph Embedding
How to find someone similar (Being connected to similar other entities)?

Graph Embeddings (e.g., Node2Vec) that encode network position into a vector, then find nearest neighbors.

JanusGraph can technically store vector embeddings, but with significant limitations. It's a choice between simple storage within the graph and high-performance search using a dedicated database.

# API vs Websocket
## Use WebSocket when:

Your API needs to support complex, interactive queries from an investigation dashboard (e.g., "expand this node's 2-hop network, filter by CC, then find paths to another node").

You are building a dedicated backend service that maintains a connection pool to JanusGraph.

You want to use the native, type-safe Gremlin language drivers (like gremlin-python) for building and sending traversals.