1. Network Score (25%)
Calculates the person's social network structure:

Connections: Counts total connections (both().count())

Density: Measures how interconnected their contacts are using edges/(nodes*(nodes-1))

Formula: min(1.0, (connections * 0.01) + (density * 0.5))

Higher scores for more connections and denser networks

2. Behavioral Score (30%)
Analyzes communication patterns via COMMUNICATED_WITH edges:

Frequency: Number of communication events

Unique Contacts: Number of distinct people contacted

Duration: Average communication duration in seconds

Formula: min(1.0, (frequency * 0.02) + (unique_contacts * 0.03) + (avg_duration_hours * 0.3))

3. Association Score (20%)
Evaluates connections to high-risk entities:

High-risk projects: Associates working on sensitive projects (WORKS_ON edges with 'sensitive' Status)

Suspicious relations: Connections with criminal/suspect relationships via HAS_RELATIONSHIP/IS_TARGET_OF edges

Formula: min(1.0, (high_risk_projects * 0.2) + (suspicious_relations * 0.1))

4. Temporal Score (12.5%)
Identifies suspicious timing patterns:

Counts communications occurring between midnight and 5:59 AM (0-5 hours)

Formula: min(1.0, late_night_comms * 0.1)

Each late-night communication adds 0.1 to the score

5. Location Score (12.5%)
Tracks visits to sensitive locations:

Counts visits to government, military, or high-security buildings

Formula: min(1.0, sensitive_location_visits * 0.15)

Each sensitive location visit adds 0.15 to the score

Overall Risk Score
The final score is the average of all five component scores:
(network + behavioral + association + temporal + location) / 5

Each component score is capped at 1.0, and the overall score ranges from 0 (low risk) to 1 (high risk).