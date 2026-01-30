package repository

import (
<<<<<<< HEAD
	"context"
=======
>>>>>>> a36ca16 (investigation)
	"encoding/json"
	"fmt"
	"math"
	"reflect"
	"regexp"
	"sort"
	"strconv"

	gremlingo "github.com/apache/tinkerpop/gremlin-go/v3/driver"
)

type GraphRepository struct {
	Client *gremlingo.Client
	Cache  *RedisCache
}

// getCached attempts to retrieve data from Redis cache
func (r *GraphRepository) getCached(ctx context.Context, key string) (interface{}, bool) {
	if r.Cache == nil {
		return nil, false
	}

	val, err := r.Cache.Get(ctx, key)
	if err != nil || val == nil {
		return nil, false
	}

	return val, true
}

// setCached stores data in Redis cache
func (r *GraphRepository) setCached(ctx context.Context, key string, value interface{}) {
	if r.Cache == nil {
		return
	}

	_ = r.Cache.Set(ctx, key, value)
}

// Phase 1: Target Identification (Complete 360-degree view)
func (r *GraphRepository) GetFullConnections(personID string) ([]map[string]interface{}, error) {
	query := `g.V().has('person', 'pg_id', targetID).limit(1).as('s').union(
        // Path 1: Direct links (Vehicle, Place, etc.)
        outE().as('e').inV().as('t').select('e','t')
            .project('label', 'rel', 'name', 'props', 'id')
            .by(select('t').label())
            .by(select('e').label())
            .by(select('t').coalesce(values('Name'), values('Building_Name'), values('Registration_Number'), constant('Unknown')))
            .by(select('e').valueMap()) 
            .by(select('t').values('pg_id')),
        
        // Path 2: Social links via Bridge
        bothE('HAS_RELATIONSHIP', 'IS_TARGET_OF').otherV().hasLabel('person_relationship').as('b')
            .both('HAS_RELATIONSHIP', 'IS_TARGET_OF').hasLabel('person').where(neq('s')).as('p')
            .select('b').project('label', 'rel', 'name', 'props', 'id')
            .by(constant('person'))
            .by(out('FOLLOWS_RULE').out('DIRECT_ROLE').values('Value')) 
            .by(select('p').coalesce(values('Name'), constant('Unknown')))
            .by(elementMap()) 
            .by(select('p').values('pg_id'))
    ).toList()`

	bindings := map[string]interface{}{"targetID": personID}
	resultSet, err := r.Client.Submit(query, bindings)
	if err != nil {
		return nil, err
	}
	// Use helper
	results, err := resultSet.All()
	if err != nil {
		return nil, err
	}
	return cleanGremlinResult(results), nil
}

// Phase 2: Pattern Analysis (Parking History)
func (r *GraphRepository) GetParkingHistory(personID string) ([]map[string]interface{}, error) {
	query := `g.V().has('person', 'pg_id', targetID).limit(1).
		out('OWNS_VEHICLE').as('v').
		outE('PARKED_AT').as('e').
		inV().hasLabel('carpark').as('c').
		out('BELONGS_TO').as('b').
		// Fix: Use valueMap() for edge 'e' to avoid RelationIdentifier error
		select('v','e','c','b').by(valueMap(true)).by(valueMap()).by(valueMap(true)).by(valueMap(true)).toList()`

	bindings := map[string]interface{}{"targetID": personID}
	resultSet, err := r.Client.Submit(query, bindings)
	if err != nil {
		return nil, err
	}
	results, err := resultSet.All()
	if err != nil {
		return nil, err
	}
	return cleanGremlinResult(results), nil
}

// Phase 2: Pattern Analysis (Call Logs)
func (r *GraphRepository) GetCallLogs(personID string) ([]map[string]interface{}, error) {
	query := `g.V().has('person', 'pg_id', targetID).limit(1).outE('COMMUNICATED_WITH').as('e')
        .inV().as('t')
        .project('edge_props', 'target_props')
        .by(select('e').valueMap()) 
        .by(select('t').valueMap(true))
        .toList()`

	bindings := map[string]interface{}{"targetID": personID}
	resultSet, err := r.Client.Submit(query, bindings)
	if err != nil {
		return nil, err
	}
	results, err := resultSet.All()
	if err != nil {
		return nil, err
	}
	return cleanGremlinResult(results), nil
}

// Phase 3: Risk Scoring (Operational Missions)
func (r *GraphRepository) GetMissions(personID string) (map[string]interface{}, error) {
	query := `g.V().has('person', 'pg_id', targetID).as('person')
              .out('WORKS_ON').hasLabel('project').as('project')
              .in('PART_OF').hasLabel('mission').as('mission')
              .select('project', 'mission')
              .by(valueMap(true))
              .toList()`

	bindings := map[string]interface{}{"targetID": personID}
	resultSet, err := r.Client.Submit(query, bindings)
	if err != nil {
		return nil, err
	}
	results, err := resultSet.All()
	if err != nil {
		return nil, err
	}

	cleaned := cleanGremlinResult(results)

	if len(cleaned) == 0 {
		return map[string]interface{}{
			"person_id":      personID,
			"total_missions": 0,
			"missions":       []interface{}{},
		}, nil
	}

	// Format results similar to Python version
	missions := []map[string]interface{}{}
	for _, r := range cleaned {
		// Helper function to get value from valueMap(true) structure
		getVal := func(m map[string]interface{}, key string) interface{} {
			// valueMap(true) returns properties in a "properties" map
			if properties, ok := m["properties"]; ok {
				if props, ok := properties.(map[string]interface{}); ok {
					if val, ok := props[key]; ok {
						// Handle array values (Gremlin returns arrays for properties)
						switch v := val.(type) {
						case []interface{}:
							if len(v) > 0 {
								return v[0]
							}
						default:
							return v
						}
					}
				}
			}
			// Also check directly in case structure is different
			if val, ok := m[key]; ok {
				switch v := val.(type) {
				case []interface{}:
					if len(v) > 0 {
						return v[0]
					}
				default:
					return v
				}
			}
			return "N/A"
		}

		projectMap, _ := r["project"].(map[string]interface{})
		missionMap, _ := r["mission"].(map[string]interface{})

		missions = append(missions, map[string]interface{}{
			"mission_id":   getVal(missionMap, "pg_id"),
			"mission_name": getVal(missionMap, "Name"),
<<<<<<< HEAD
			"job_number":   getVal(missionMap, "Job_Number"),
			"status":       getVal(missionMap, "Status"),
			"start_date":   getVal(missionMap, "Start_Date"),
			"end_date":     getVal(missionMap, "End_Date"),
			"description":  getVal(missionMap, "Description"),
=======
>>>>>>> a36ca16 (investigation)
			"via_project": map[string]interface{}{
				"project_id":   getVal(projectMap, "pg_id"),
				"project_name": getVal(projectMap, "Name"),
			},
		})
	}

	return map[string]interface{}{
		"person_id":      personID,
		"total_missions": len(missions),
		"missions":       missions,
	}, nil
}

// Fixed: Helper for direct relationships (IMSI, IMEI, etc.)
func (r *GraphRepository) GetDirectRelationships(personID, edgeLabel, targetLabel string) ([]map[string]interface{}, error) {
	// Using string concatenation for labels/steps because binding them typically doesn't work for schema elements
	// Fix: Use valueMap() (WITHOUT true) for the Edge 'e' to avoid fetching the problematic RelationIdentifier ID.
	query := "g.V().has('person', 'pg_id', targetID).limit(1).as('s').outE('" + edgeLabel + "').as('e').inV().hasLabel('" + targetLabel + "').as('t').select('s', 'e', 't').by(valueMap(true)).by(valueMap()).by(valueMap(true)).toList()"

	bindings := map[string]interface{}{
		"targetID": personID,
	}
	resultSet, err := r.Client.Submit(query, bindings)
	if err != nil {
		return nil, err
	}
	results, err := resultSet.All()
	if err != nil {
		return nil, err
	}
	return cleanGremlinResult(results), nil
}

// Generic: Get Entities by Label
func (r *GraphRepository) GetEntities(label string, limit, offset int) ([]map[string]interface{}, error) {
	query := "g.V().hasLabel('" + label + "').range(start, end).valueMap(true)"
	bindings := map[string]interface{}{
		"start": offset,
		"end":   offset + limit,
	}
	resultSet, err := r.Client.Submit(query, bindings)
	if err != nil {
		return nil, err
	}
	results, err := resultSet.All()
	if err != nil {
		return nil, err
	}
	return cleanGremlinResult(results), nil
}

// Person Lookup
func (r *GraphRepository) GetPersonByID(personID string) ([]map[string]interface{}, error) {
	ctx := context.Background()
	cacheKey := fmt.Sprintf("person:id:%s", personID)

	// Try to get from cache
	if cached, found := r.getCached(ctx, cacheKey); found {
		if result, ok := cached.([]interface{}); ok {
			// Convert []interface{} back to []map[string]interface{}
			converted := make([]map[string]interface{}, len(result))
			for i, item := range result {
				if m, ok := item.(map[string]interface{}); ok {
					converted[i] = m
				}
			}
			return converted, nil
		}
	}

	// Cache miss - query Gremlin
	query := "g.V().has('person', 'pg_id', targetID).limit(1).valueMap(true)"
	bindings := map[string]interface{}{"targetID": personID}
	resultSet, err := r.Client.Submit(query, bindings)
	if err != nil {
		return nil, err
	}
	results, err := resultSet.All()
	if err != nil {
		return nil, err
	}

	cleaned := cleanGremlinResult(results)

	// Store in cache
	r.setCached(ctx, cacheKey, cleaned)

	return cleaned, nil
}

func (r *GraphRepository) GetPersonByTelephone(tel string) ([]map[string]interface{}, error) {
	query := "g.V().has('person', 'Telephone', tel).valueMap(true)"
	bindings := map[string]interface{}{"tel": tel}
	resultSet, err := r.Client.Submit(query, bindings)
	if err != nil {
		return nil, err
	}
	results, err := resultSet.All()
	if err != nil {
		return nil, err
	}
	return cleanGremlinResult(results), nil
}

// Relationship Details
func (r *GraphRepository) GetRelationshipDetails(idA, idB string) ([]map[string]interface{}, error) {
	query := `g.V().has('person', 'pg_id', idA).limit(1).as('a')
		.out('HAS_RELATIONSHIP').hasLabel('person_relationship').as('bridge')
		.filter(out('IS_TARGET_OF').has('person', 'pg_id', idB))
		.project('props', 'role')
		.by(valueMap(true))
		.by(out('FOLLOWS_RULE').out('DIRECT_ROLE').values('Value'))
		.toList()`

	bindings := map[string]interface{}{"idA": idA, "idB": idB}
	resultSet, err := r.Client.Submit(query, bindings)
	if err != nil {
		return nil, err
	}
	results, err := resultSet.All()
	if err != nil {
		return nil, err
	}
	return cleanGremlinResult(results), nil
}

// Person Relationships (Social Graph)
func (r *GraphRepository) GetPersonRelationships(personID string) ([]map[string]interface{}, error) {
	query := `g.V().has('person', 'pg_id', targetID).limit(1).as('s')
		.bothE('HAS_RELATIONSHIP', 'IS_TARGET_OF').as('e')
		.otherV().hasLabel('person_relationship').as('bridge')
		.both('HAS_RELATIONSHIP', 'IS_TARGET_OF').hasLabel('person').where(neq('s')).as('t')
		.select('bridge').out('FOLLOWS_RULE').as('rule')
		.project('source', 'edge_label', 'bridge', 'rule', 'target')
		.by(select('s').project('id', 'label', 'properties').by(coalesce(values('pg_id'), id())).by(label()).by(valueMap()))
		.by(select('e').label())
		.by(select('bridge').valueMap(true))
		.by(select('rule').valueMap(true))
		.by(select('t').project('id', 'label', 'properties').by(coalesce(values('pg_id'), id())).by(label()).by(valueMap()))`

	bindings := map[string]interface{}{"targetID": personID}
	resultSet, err := r.Client.Submit(query, bindings)
	if err != nil {
		return nil, err
	}
	results, err := resultSet.All()
	if err != nil {
		return nil, err
	}
	return cleanGremlinResult(results), nil
}

// Location Occupants
func (r *GraphRepository) GetLocationOccupants(label, pgID, timeFilter string) ([]map[string]interface{}, error) {
	if label != "building" && label != "carpark" {
		return nil, nil
	}

	query := "g.V().has('" + label + "', 'pg_id', pgID).limit(1)"
	if label == "building" {
		query += ".in('BELONGS_TO').as('carpark')"
	} else {
		query += ".as('carpark')"
	}

	query += ".out('BELONGS_TO').as('bld').select('carpark').inE('PARKED_AT')"

	if timeFilter != "" {
		query += ".has('Entry_DateTime', textContains(timeStr))"
	}

	query += ".as('event').outV().as('vehicle')" +
		".in('OWNS_VEHICLE').as('person')" +
		".select('person', 'vehicle', 'event', 'carpark', 'bld')" +
		// Fix: Use valueMap() for edge 'event' (3rd item) to avoid RelationIdentifier error
		".by(valueMap(true)).by(valueMap(true)).by(valueMap()).by(valueMap(true)).by(valueMap(true)).toList()"

	bindings := map[string]interface{}{"pgID": pgID, "timeStr": timeFilter}
	resultSet, err := r.Client.Submit(query, bindings)
	if err != nil {
		return nil, err
	}
	results, err := resultSet.All()
	if err != nil {
		return nil, err
	}
	return cleanGremlinResult(results), nil
}

// =========================================================
// PHASE 1: TARGET IDENTIFICATION METHODS
// =========================================================

func (r *GraphRepository) GetTargetOverview(personID string) (map[string]interface{}, error) {
	query := `g.V().has('person', 'pg_id', targetID).limit(1).as('p')
        .project('person', 'connections', 'missions', 'projects', 'vehicles', 'devices')
            .by(project('id', 'label', 'properties').by(coalesce(values('pg_id'), id())).by(label()).by(valueMap()))
            .by(bothE('HAS_RELATIONSHIP', 'IS_TARGET_OF', 'COMMUNICATED_WITH', 'VISITED', 'OWNS_VEHICLE', 'WORKS_ON', 'PART_OF', 'HAS_IMSI', 'HAS_IMEI', 'HAS_MSISDN', 'BELONGS_TO').count())
            .by(out('WORKS_ON').hasLabel('project').in('PART_OF').hasLabel('mission').count())
            .by(out('WORKS_ON').hasLabel('project').count())
            .by(out('OWNS_VEHICLE').hasLabel('vehicle').count())
            .by(out('HAS_MSISDN', 'HAS_IMEI', 'HAS_IMSI').count())`

	bindings := map[string]interface{}{"targetID": personID}
	resultSet, err := r.Client.Submit(query, bindings)
	if err != nil {
		return nil, err
	}
	results, err := resultSet.All()
	if err != nil {
		return nil, err
	}
	cleaned := cleanGremlinResult(results)
	if len(cleaned) > 0 {
		return cleaned[0], nil
	}
	return nil, nil
}

func (r *GraphRepository) GetPersonNetworkGraph(personID string, depth int) (map[string]interface{}, error) {
	query := `g.V().has('person', 'pg_id', targetID).dedup().by('pg_id').limit(1).fold().unfold().aggregate('v')
        .union(
            identity(),
            repeat(
                bothE('HAS_RELATIONSHIP', 'IS_TARGET_OF', 'COMMUNICATED_WITH', 'VISITED', 'OWNS_VEHICLE', 'WORKS_ON', 'PART_OF', 'HAS_IMSI', 'HAS_IMEI', 'HAS_MSISDN', 'BELONGS_TO').as('edge')
                .otherV().where(without('v')).aggregate('v')
                .select('edge').aggregate('e').otherV()
            ).times(depth as Integer)
        ).fold().limit(1)
        .project('vertices','edges')
            .by(select('v').unfold().dedup().project('id','label','properties')
                .by(id())
                .by(label())
                .by(valueMap()).fold())
            .by(coalesce(select('e').unfold().dedup().project('source','target','label','properties')
                .by(outV().id())
                .by(inV().id())
                .by(label())
                .by(valueMap()).fold(), constant([])))`

	bindings := map[string]interface{}{"targetID": personID, "depth": depth}
	resultSet, err := r.Client.Submit(query, bindings)
	if err != nil {
		return nil, err
	}
	results, err := resultSet.All()
	if err != nil {
		return nil, err
	}
	cleaned := cleanGremlinResult(results)
	if len(cleaned) > 0 {
		return cleaned[0], nil
	}
	return nil, nil
}

func (r *GraphRepository) GetEntityNetworkGraph(id string, label string, depth int) (map[string]interface{}, error) {
	startStep := "g.V().has('pg_id', targetID)"
	if label != "" && label != "undefined" {
		startStep = "g.V().has('" + label + "', 'pg_id', targetID)"
	}

	query := startStep + `.dedup().by('pg_id').limit(1).fold().unfold().aggregate('v')
        .union(
            identity(),
            repeat(
                bothE().as('edge')
                .otherV().where(without('v')).aggregate('v')
                .select('edge').aggregate('e').otherV()
            ).times(depth as Integer)
        ).fold().limit(1)
        .project('vertices','edges')
            .by(select('v').unfold().dedup().project('id','label','properties')
                .by(id())
                .by(label())
                .by(valueMap()).fold())
            .by(coalesce(select('e').unfold().dedup().project('source','target','label','properties')
                .by(outV().id())
                .by(inV().id())
                .by(label())
                .by(valueMap()).fold(), constant([])))`

	bindings := map[string]interface{}{"targetID": id, "depth": depth}
	resultSet, err := r.Client.Submit(query, bindings)
	if err != nil {
		return nil, err
	}
	results, err := resultSet.All()
	if err != nil {
		return nil, err
	}
	cleaned := cleanGremlinResult(results)
	if len(cleaned) > 0 {
		return cleaned[0], nil
	}
	return nil, nil
}

func (r *GraphRepository) GetPersonIMSIs(personID string) ([]map[string]interface{}, error) {
	// Optimized query: Fetches Person -> IMSI -> Telco in a single traversal
	query := `g.V().has('person', 'pg_id', targetID).limit(1).as('s')
		.outE('HAS_IMSI').as('e')
		.inV().as('t')
		.project('s', 'e', 't', 'telco')
		.by(select('s').valueMap(true))
		.by(select('e').valueMap())
		.by(select('t').valueMap(true))
		.by(coalesce(out('ISSUED_BY').valueMap(true), constant([:])))`

	bindings := map[string]interface{}{"targetID": personID}
	resultSet, err := r.Client.Submit(query, bindings)
	if err != nil {
		return nil, err
	}
	results, err := resultSet.All()
	if err != nil {
		return nil, err
	}
	return cleanGremlinResult(results), nil
}

func (r *GraphRepository) GetDegreeAnalysis(personID string, maxDepth int) (map[string]interface{}, error) {
	query := `g.V().has('person', 'pg_id', targetID).limit(1).barrier().as('v')
		.project('degree_counts', 'total_edges', 'total_nodes')
		.by(
			emit().repeat(
				bothE('HAS_RELATIONSHIP', 'IS_TARGET_OF', 'COMMUNICATED_WITH', 'VISITED', 'OWNS_VEHICLE', 'WORKS_ON', 'PART_OF', 'HAS_IMSI', 'HAS_IMEI', 'HAS_MSISDN', 'BELONGS_TO').otherV()
				.dedup()
			).times(maxDepth as Integer).groupCount().by(loops())
		)
		.by(bothE('HAS_RELATIONSHIP', 'IS_TARGET_OF', 'COMMUNICATED_WITH', 'VISITED', 'OWNS_VEHICLE', 'WORKS_ON', 'PART_OF', 'HAS_IMSI', 'HAS_IMEI', 'HAS_MSISDN', 'BELONGS_TO').count())
		.by(
			emit().repeat(
				bothE('HAS_RELATIONSHIP', 'IS_TARGET_OF', 'COMMUNICATED_WITH', 'VISITED', 'OWNS_VEHICLE', 'WORKS_ON', 'PART_OF', 'HAS_IMSI', 'HAS_IMEI', 'HAS_MSISDN', 'BELONGS_TO').otherV()
				.dedup()
			).times(maxDepth as Integer).dedup().count()
		)`

	bindings := map[string]interface{}{"targetID": personID, "maxDepth": maxDepth}
	resultSet, err := r.Client.Submit(query, bindings)
	if err != nil {
		return nil, err
	}
	results, err := resultSet.All()
	if err != nil {
		return nil, err
	}
	cleaned := cleanGremlinResult(results)
	if len(cleaned) > 0 {
		return cleaned[0], nil
	}
	return nil, nil
}

func (r *GraphRepository) GetEntityTimeline(personID string) ([]map[string]interface{}, error) {
	query := `g.V().has('person', 'pg_id', targetID).limit(1).as('p')
        .union(
            outE('VISITED').as('e').project('type','timestamp','details','entity')
                .by(constant('visit'))
                .by(coalesce(values('Start_Date'), values('End_Date'), constant('')))
                .by(valueMap())
                .by(inV().valueMap(true)),
            outE('COMMUNICATED_WITH').as('e').project('type','timestamp','details','entity')
                .by(constant('call'))
                .by(coalesce(values('date_of_call'), constant('')))
                .by(valueMap())
                .by(inV().valueMap(true)),
            outE('PARKED_AT').as('e').project('type','timestamp','details','entity')
                .by(constant('parking'))
                .by(coalesce(values('Entry_DateTime'), values('Exit_DateTime'), constant('')))
                .by(valueMap())
                .by(inV().valueMap(true))
        )
        .order().by('timestamp')`

	bindings := map[string]interface{}{"targetID": personID}
	resultSet, err := r.Client.Submit(query, bindings)
	if err != nil {
		return nil, err
	}
	results, err := resultSet.All()
	if err != nil {
		return nil, err
	}
	return cleanGremlinResult(results), nil
}

// =========================================================
// PHASE 2: PATTERN ANALYSIS METHODS
// =========================================================

func (r *GraphRepository) GetCommunicationPatterns(personID string) (map[string]interface{}, error) {
	query := `g.V().has('person', 'pg_id', targetID).limit(1).as('p')
        .outE('COMMUNICATED_WITH').fold().as('all_calls')
        .project('total_calls', 'unique_contacts', 'call_directions', 'top_contacts', 'hourly_pattern')
            .by(select('all_calls').unfold().count())
            .by(select('all_calls').unfold().inV().dedup().count())
            .by(select('all_calls').unfold().groupCount().by('call_direction'))
            .by(select('all_calls').unfold().inV().groupCount().by('Telephone').order(local).by(values, desc).limit(10))
            .by(select('all_calls').unfold().groupCount().by(
                coalesce(
                    values('ans_time').map{it.get().toString().substring(0, 2).toInteger()},
                    constant(0)
                )
            ))`

	bindings := map[string]interface{}{"targetID": personID}
	resultSet, err := r.Client.Submit(query, bindings)
	if err != nil {
		return nil, err
	}
	results, err := resultSet.All()
	if err != nil {
		return nil, err
	}
	cleaned := cleanGremlinResult(results)
	if len(cleaned) > 0 {
		return cleaned[0], nil
	}
	return nil, nil
}

func (r *GraphRepository) GetLocationPatterns(personID string) (map[string]interface{}, error) {
	query := `g.V().has('person', 'pg_id', targetID).limit(1).as('p')
        .outE('VISITED').fold().as('all_visits')
        .project('total_visits', 'unique_locations', 'frequent_locations', 'location_types')
            .by(select('all_visits').unfold().count())
            .by(select('all_visits').unfold().inV().hasLabel('place').dedup().count())
            .by(select('all_visits').unfold().inV().hasLabel('place').out('LOCATED_AT').hasLabel('building')
                .groupCount().by('Building_Name').order(local).by(values, desc).limit(5))
            .by(select('all_visits').unfold().inV().hasLabel('place').out('LOCATED_AT').hasLabel('building')
                .groupCount().by('Building_Type'))`

	bindings := map[string]interface{}{"targetID": personID}
	resultSet, err := r.Client.Submit(query, bindings)
	if err != nil {
		return nil, err
	}
	results, err := resultSet.All()
	if err != nil {
		return nil, err
	}
	cleaned := cleanGremlinResult(results)
	if len(cleaned) > 0 {
		return cleaned[0], nil
	}
	return nil, nil
}

func (r *GraphRepository) GetCoConspirators() ([]map[string]interface{}, error) {
	query := `g.V().hasLabel('person').has('is_suspect', within(true, 'true')).as('s')
        .union(
            both('HAS_RELATIONSHIP', 'IS_TARGET_OF').hasLabel('person_relationship')
            .both('HAS_RELATIONSHIP', 'IS_TARGET_OF').hasLabel('person'),
            both('COMMUNICATED_WITH').hasLabel('person')
        ).where(neq('s'))
        .groupCount()
        .unfold()
        .filter(select(values).is(gt(0)))
        .order().by(values, desc)
        .project('person', 'suspect_count')
            .by(select(keys).valueMap(true))
            .by(select(values))`

	resultSet, err := r.Client.Submit(query, nil)
	if err != nil {
		return nil, err
	}
	results, err := resultSet.All()
	if err != nil {
		return nil, err
	}
	return cleanGremlinResult(results), nil
}

func (r *GraphRepository) GetConnectedCells() ([]map[string]interface{}, error) {
	// Finds triangles (cliques of 3) which represent the smallest tightly-knit cells
	query := `g.V().hasLabel('person').as('a')
        .both('HAS_RELATIONSHIP', 'COMMUNICATED_WITH').hasLabel('person').as('b')
        .where(gt('a'))
        .both('HAS_RELATIONSHIP', 'COMMUNICATED_WITH').hasLabel('person').as('c')
        .where(gt('b'))
        .where(both('HAS_RELATIONSHIP', 'COMMUNICATED_WITH').as('a'))
        .path()
        .by(project('id', 'name').by(coalesce(values('pg_id'), id())).by(coalesce(values('Name'), constant('Unknown'))))`

	resultSet, err := r.Client.Submit(query, nil)
	if err != nil {
		return nil, err
	}
	results, err := resultSet.All()
	if err != nil {
		return nil, err
	}
	// The results are paths of 3 nodes. We'll simplify them into a list of "cells"
	cells := []map[string]interface{}{}
	for _, res := range results {
		path := cleanValue(res.GetInterface())
		if p, ok := path.([]interface{}); ok {
			cells = append(cells, map[string]interface{}{
				"members": p,
				"size":    len(p),
			})
		}
	}
	return cells, nil
}

func (r *GraphRepository) GetTemporalPatterns(personID string) (map[string]interface{}, error) {
	query := `g.V().has('person', 'pg_id', targetID).limit(1).as('p')
        .union(
            outE('COMMUNICATED_WITH').values('date_of_call', 'ans_time'),
            outE('VISITED').values('Start_Date'),
            outE('PARKED_AT').values('Entry_DateTime')
        ).fold().as('timestamps')
        .project('day_distribution', 'hour_distribution', 'monthly_trend', 'peak_hours')
            .by(select('timestamps').unfold()
                .map{
                    def s = it.get().toString()
                    if (s.contains('/')) {
                       def parts = s.split('/')
                       return parts.length >= 3 ? parts[2] + "-" + parts[1] : s
                    }
                    return s.substring(0, 7)
                }
                .groupCount().order(local).by(values, desc))
            .by(select('timestamps').unfold()
                .filter{it.get().toString().contains(':')}
                .map{it.get().toString().split(':')[0]}
                .groupCount())
            .by(select('timestamps').unfold()
                .map{
                    def s = it.get().toString()
                    if (s.contains('/')) {
                       def parts = s.split('/')
                       return parts.length >= 3 ? parts[2] + "-" + parts[1] : s
                    }
                    return s.substring(0, 7)
                }
                .groupCount())
            .by(select('timestamps').unfold()
                .filter{it.get().toString().contains(':')}
                .map{it.get().toString().split(':')[0]}
                .groupCount().order(local).by(values, desc).limit(3))`

	bindings := map[string]interface{}{"targetID": personID}
	resultSet, err := r.Client.Submit(query, bindings)
	if err != nil {
		return nil, err
	}
	results, err := resultSet.All()
	if err != nil {
		return nil, err
	}
	cleaned := cleanGremlinResult(results)
	if len(cleaned) > 0 {
		return cleaned[0], nil
	}
	return nil, nil
}

func (r *GraphRepository) GetAssociationPatterns(personID string) (map[string]interface{}, error) {
	query := `g.V().has('person', 'pg_id', targetID).limit(1).as('p')
        .sideEffect(
            union(
                bothE('HAS_RELATIONSHIP', 'IS_TARGET_OF').otherV().hasLabel('person_relationship')
                    .both('HAS_RELATIONSHIP', 'IS_TARGET_OF').hasLabel('person').where(neq('p')),
                outE('COMMUNICATED_WITH').inV().hasLabel('person')
            ).dedup().aggregate('associates')
        )
        .project('total_associates', 'relationship_types', 'communication_frequency', 'shared_locations')
            .by(coalesce(select('associates').unfold().count(), constant(0)))
            .by(coalesce(
                select('p').bothE('HAS_RELATIONSHIP', 'IS_TARGET_OF').otherV().as('bridge')
                .bothE('HAS_RELATIONSHIP', 'IS_TARGET_OF').otherV().where(within('associates'))
                .select('bridge')
                .out('FOLLOWS_RULE').out('DIRECT_ROLE').values('Value')
                .groupCount(), constant([:])))
            .by(coalesce(select('associates').unfold()
                .inE('COMMUNICATED_WITH').where(outV().as('p')).count(), constant(0)))
            .by(coalesce(select('associates').unfold()
                .out('VISITED').hasLabel('place')
                .where(__.in('VISITED').as('p')).count(), constant(0)))`

	bindings := map[string]interface{}{"targetID": personID}
	resultSet, err := r.Client.Submit(query, bindings)
	if err != nil {
		return nil, err
	}
	results, err := resultSet.All()
	if err != nil {
		return nil, err
	}
	cleaned := cleanGremlinResult(results)
	if len(cleaned) > 0 {
		return cleaned[0], nil
	}
	return nil, nil
}

func (r *GraphRepository) GetStalkingPatterns() ([]map[string]interface{}, error) {
	query := `g.V().hasLabel('person').has('is_protected', within(true, 'true'))
  .as('target')
  .out('VISITED')
  .hasLabel('place')
  .in('VISITED')
  .hasLabel('person')
  .where(neq('target'))
  .groupCount()
  .by(project('id', 'name', 'target_name')
     .by(values('pg_id'))
     .by(coalesce(values('Name'), constant('Unknown')))
     .by(select('target').values('Name')))
  .order(local).by(values, desc)
  .unfold()
  .filter(select(values).is(gt(3)))
  .project('stalker', 'co_location_count')
  .by(select(keys))
  .by(select(values))`

	resultSet, err := r.Client.Submit(query, nil)
	if err != nil {
		return nil, err
	}
	results, err := resultSet.All()
	if err != nil {
		return nil, err
	}
	return cleanGremlinResult(results), nil
}

// =========================================================
// PHASE 3: RISK SCORING METHODS
// =========================================================

func (r *GraphRepository) CalculateRiskScore(personID string) (map[string]interface{}, error) {
	query := `g.V().has('person', 'pg_id', targetID).limit(1).as('p')
        .project('network', 'behavioral', 'association', 'temporal', 'location')
            // Network Score
            .by(project('score', 'connections', 'density')
                .by(project('c', 'e')
                    .by(both().count())
                    .by(bothE().count())
                    .map{ m -> 
                        def counts = m.get();
                        def c = (double)counts.c;
                        def e = (double)counts.e;
                        def density = (c > 1) ? (e / (c * (c - 1))) : 0;
                        // Normalize: connections (up to 50 = 0.5) + density (0.5)
                        return Math.min(1.0, (c * 0.01) + (density * 0.5));
                    })
                .by(both().count())
                .by(project('c', 'e').by(both().count()).by(bothE().count()).map{
                    def counts = it.get();
                    def c = (double)counts.c;
                    def e = (double)counts.e;
                    return (c > 1) ? (e / (c * (c - 1))) : 0;
                }))
            // Behavioral Score
            .by(project('score', 'frequency', 'unique_contacts', 'duration')
                .by(outE('COMMUNICATED_WITH').fold().project('f', 'u', 'd')
                    .by(unfold().count())
                    .by(unfold().inV().dedup().count())
                    .by(unfold().values('duration_sec').mean().coalesce(identity(), constant(0)))
                    .map{ m -> 
                        def it = m.get();
                        // Normalize: freq (up to 20 = 0.4), contacts (up to 10 = 0.3), duration (up to 1hr = 0.3)
                        return Math.min(1.0, (it.f * 0.02) + (it.u * 0.03) + ((it.d / 3600.0) * 0.3));
                    })
                .by(outE('COMMUNICATED_WITH').count())
                .by(outE('COMMUNICATED_WITH').inV().dedup().count())
                .by(outE('COMMUNICATED_WITH').values('duration_sec').mean().coalesce(identity(), constant(0))))
            // Association Score
            .by(project('score', 'high_risk_count', 'suspicious_relations')
                .by(both().hasLabel('person').fold().as('associates')
                    .project('h', 's')
                    .by(select('associates').unfold().filter(out('WORKS_ON').has('Status', 'sensitive')).count())
                    .by(select('associates').unfold().filter(bothE('HAS_RELATIONSHIP', 'IS_TARGET_OF')
                        .otherV().hasLabel('person_relationship')
                        .out('FOLLOWS_RULE').has('Direct_Relationship', within('suspect', 'criminal'))).count())
                    .map{ m -> 
                        def it = m.get();
                        // Normalize: high risk projects (0.6) + suspicious relations (0.4)
                        return Math.min(1.0, (it.h * 0.2) + (it.s * 0.1));
                    })
                .by(both().hasLabel('person').filter(out('WORKS_ON').has('Status', 'sensitive')).count())
                .by(both().hasLabel('person').filter(bothE('HAS_RELATIONSHIP', 'IS_TARGET_OF')
                    .otherV().hasLabel('person_relationship')
                    .out('FOLLOWS_RULE').has('Direct_Relationship', within('suspect', 'criminal'))).count()))
            // Temporal Score (Already normalized range approx 0-0.5)
            .by(coalesce(
                outE('COMMUNICATED_WITH').values('ans_time')
                .map{it.get().toString().split(':')[0].toInteger()}.fold().as('hours')
                .select('hours').unfold().filter{it.get() >= 0 && it.get() <= 5}.count()
                .map{ Math.min(1.0, it.get() * 0.1) },
                constant(0.0)
            ))
            // Location Score (Already normalized range approx 0-0.45)
            .by(coalesce(
                out('VISITED').hasLabel('place')
                .out('LOCATED_AT').hasLabel('building')
                .has('Building_Type', within('government', 'military', 'high_security')).count()
                .map{ Math.min(1.0, it.get() * 0.15) },
                constant(0.0)
            ))
        .as('scores')
        .project('overall', 'details')
            .by(select('scores').map{
                def s = it.get();
                return (s.network.score + s.behavioral.score + s.association.score + s.temporal + s.location) / 5.0;
            })
            .by(select('scores'))`

	bindings := map[string]interface{}{"targetID": personID}
	resultSet, err := r.Client.Submit(query, bindings)
	if err != nil {
		return nil, err
	}
	results, err := resultSet.All()
	if err != nil {
		return nil, err
	}
	cleaned := cleanGremlinResult(results)
	if len(cleaned) > 0 {
		return cleaned[0], nil
	}
	return nil, nil
}

func (r *GraphRepository) GetRiskFactors(personID string) ([]map[string]interface{}, error) {
	query := `g.V().has('person', 'pg_id', targetID).limit(1).as('p')
        .union(
            // High network connectivity
            project('type', 'description', 'score')
                .by(constant('network'))
                .by(constant('Extensive network connections'))
                .by(coalesce(both().count().math('_ / 50').choose(is(gt(1)), constant(1.0), identity()), constant(0))),
            // Communication with suspicious entities
            project('type', 'description', 'score')
                .by(constant('communication'))
                .by(constant('Communicates with high-risk entities'))
                .by(coalesce(outE('COMMUNICATED_WITH').inV().has('type', within('suspicious', 'monitored')).count().math('_ / 10').choose(is(gt(1)), constant(1.0), identity()), constant(0))),
            // Visits to sensitive locations
            project('type', 'description', 'score')
                .by(constant('location'))
                .by(constant('Frequent visits to sensitive locations'))
                .by(coalesce(out('VISITED').hasLabel('place').out('LOCATED_AT').has('Building_Type', 'high_security').count().math('_ / 5').choose(is(gt(1)), constant(1.0), identity()), constant(0))),
            // Unusual timing patterns
            project('type', 'description', 'score')
                .by(constant('temporal'))
                .by(constant('Unusual activity timing'))
                .by(coalesce(outE('COMMUNICATED_WITH').values('ans_time')
                    .map{it.get().toString().split(':')[0].toInteger()}.fold().as('hours')
                    .select('hours').unfold().filter{it.get() >= 0 && it.get() <= 5}.count().math('_ / 20').choose(is(gt(1)), constant(1.0), identity()), constant(0)))
        ).dedup()`

	bindings := map[string]interface{}{"targetID": personID}
	resultSet, err := r.Client.Submit(query, bindings)
	if err != nil {
		return nil, err
	}
	results, err := resultSet.All()
	if err != nil {
		return nil, err
	}
	return cleanGremlinResult(results), nil
}

func (r *GraphRepository) GetComparativeAnalysis(personID string) (map[string]interface{}, error) {
	// Step 1: Get target stats
	targetQuery := `g.V().has('person', 'pg_id', targetID)
        .project('connections', 'calls', 'locations', 'vehicles')
        .by(both().count())
        .by(outE('COMMUNICATED_WITH').count())
        .by(out('VISITED').count())
        .by(out('OWNS_VEHICLE').count())`

	bindings := map[string]interface{}{"targetID": personID}

	resultSet, err := r.Client.Submit(targetQuery, bindings)
	if err != nil {
		return nil, err
	}

	targetResults, err := resultSet.All()
	if err != nil {
		return nil, err
	}

	targetCleaned := cleanGremlinResult(targetResults)
	if len(targetCleaned) == 0 {
		// No target found
		return map[string]interface{}{
			"target_stats":     map[string]interface{}{},
			"peer_average":     map[string]interface{}{},
			"percentile":       0.0,
			"similar_profiles": []map[string]interface{}{},
		}, nil
	}

	targetStats := targetCleaned[0]

	// Step 2: Get peers data
	peersQuery := `g.V().hasLabel('person').has('pg_id', neq(targetID))
        .project('id', 'name', 'connections', 'calls', 'locations')
        .by(values('pg_id'))
        .by(coalesce(values('Name'), constant('Unknown')))
        .by(both().count())
        .by(outE('COMMUNICATED_WITH').count())
        .by(out('VISITED').count())`

	resultSet, err = r.Client.Submit(peersQuery, bindings)
	if err != nil {
		return nil, err
	}

	peersResults, err := resultSet.All()
	if err != nil {
		return nil, err
	}

	peersCleaned := cleanGremlinResult(peersResults)

	// Calculate comparative analysis
	return r.calculateComparativeAnalysis(targetStats, peersCleaned), nil
}

func (r *GraphRepository) calculateComparativeAnalysis(
	targetStats map[string]interface{},
	peersData []map[string]interface{},
) map[string]interface{} {

	// Extract target values
	targetConnections := extractInt(targetStats, "connections")
	targetCalls := extractInt(targetStats, "calls")
	targetLocations := extractInt(targetStats, "locations")
	targetVehicles := extractInt(targetStats, "vehicles")

	// If no peers, return basic structure
	if len(peersData) == 0 {
		return map[string]interface{}{
			"target_stats": map[string]interface{}{
				"connections": targetConnections,
				"calls":       targetCalls,
				"locations":   targetLocations,
				"vehicles":    targetVehicles,
			},
			"peer_average": map[string]interface{}{
				"avg_connections": 0.0,
				"avg_calls":       0.0,
				"avg_locations":   0.0,
			},
			"percentile":       0.0,
			"similar_profiles": []map[string]interface{}{},
		}
	}

	// Initialize totals
	totalConnections := 0
	totalCalls := 0
	totalLocations := 0
	moreConnected := 0

	// Process all peers
	peerProfiles := []map[string]interface{}{}

	for _, peer := range peersData {
		peerConnections := extractInt(peer, "connections")
		peerCalls := extractInt(peer, "calls")
		peerLocations := extractInt(peer, "locations")

		// Add to totals
		totalConnections += peerConnections
		totalCalls += peerCalls
		totalLocations += peerLocations

		// Count if more connected
		if peerConnections > targetConnections {
			moreConnected++
		}

		// Calculate similarity score
		similarityScore := calculateSimilarity(peerConnections, targetConnections)

		peerProfiles = append(peerProfiles, map[string]interface{}{
			"id":               extractValue(peer, "id"),
			"name":             extractValue(peer, "name"),
			"connections":      peerConnections,
			"similarity_score": similarityScore,
		})
	}

	// Calculate percentile
	percentile := 0.0
	if len(peersData) > 0 {
		percentile = (float64(moreConnected) / float64(len(peersData))) * 100.0
	}

	// Calculate averages
	avgConnections := 0.0
	avgCalls := 0.0
	avgLocations := 0.0
	if len(peersData) > 0 {
		avgConnections = float64(totalConnections) / float64(len(peersData))
		avgCalls = float64(totalCalls) / float64(len(peersData))
		avgLocations = float64(totalLocations) / float64(len(peersData))
	}

	// Sort similar profiles by similarity score (descending)
	sort.Slice(peerProfiles, func(i, j int) bool {
		scoreI, _ := peerProfiles[i]["similarity_score"].(float64)
		scoreJ, _ := peerProfiles[j]["similarity_score"].(float64)
		return scoreI > scoreJ
	})

	// Take only top 5
	similarProfiles := []map[string]interface{}{}
	for i := 0; i < len(peerProfiles) && i < 5; i++ {
		similarProfiles = append(similarProfiles, peerProfiles[i])
	}

	return map[string]interface{}{
		"target_stats": map[string]interface{}{
			"connections": targetConnections,
			"calls":       targetCalls,
			"locations":   targetLocations,
			"vehicles":    targetVehicles,
		},
		"peer_average": map[string]interface{}{
			"avg_connections": avgConnections,
			"avg_calls":       avgCalls,
			"avg_locations":   avgLocations,
		},
		"percentile":       percentile,
		"similar_profiles": similarProfiles,
	}
}

// Helper functions
func extractInt(m map[string]interface{}, key string) int {
	if val, ok := m[key]; ok {
		switch v := val.(type) {
		case int:
			return v
		case int32:
			return int(v)
		case int64:
			return int(v)
		case float32:
			return int(v)
		case float64:
			return int(v)
		default:
			// Try to convert string to int
			if str, ok := v.(string); ok {
				if i, err := strconv.Atoi(str); err == nil {
					return i
				}
			}
		}
	}
	return 0
}

func extractValue(m map[string]interface{}, key string) interface{} {
	if val, ok := m[key]; ok {
		return val
	}
	return nil
}

func calculateSimilarity(peerConnections, targetConnections int) float64 {
	if peerConnections == 0 && targetConnections == 0 {
		return 1.0
	}
	return 1.0 - math.Abs(float64(peerConnections-targetConnections))/float64(peerConnections+targetConnections+1)
}

// =========================================================
// DASHBOARD METHODS
// =========================================================
func (r *GraphRepository) GetDashboardSummary() (map[string]interface{}, error) {
	summary := make(map[string]interface{})

<<<<<<< HEAD
	// Robust helper to get a single numeric count
	getCount := func(query string) int {
		resultSet, err := r.Client.Submit(query, nil)
		if err != nil {
			return 0
		}
		results, err := resultSet.All()
		if err != nil || len(results) == 0 {
			return 0
		}
		// Try to extract as int/int64
		val := results[0].GetInterface()
		if i, ok := val.(int); ok {
			return i
		}
		if i, ok := val.(int64); ok {
			return int(i)
		}
		// Fallback to regex if driver returns complex string
		re := regexp.MustCompile(`\d+`)
		matches := re.FindAllString(fmt.Sprintf("%v", val), -1)
		if len(matches) > 0 {
			v, _ := strconv.Atoi(matches[0])
			return v
		}
		return 0
	}

	// 1. Get fundamental counts
	summary["total_nodes"] = getCount(`g.V().count()`)
	summary["total_persons"] = getCount(`g.V().hasLabel('person').count()`)
	summary["total_suspects"] = getCount(`g.V().hasLabel('person').has('is_suspect', within(true, 'true')).count()`)
	summary["total_connections"] = getCount(`g.E().count()`)

	// 2. Risk Metrics - Comprehensive Global Risk Index
	totalPersons := summary["total_persons"].(int)
	totalSuspects := summary["total_suspects"].(int)

	// Calculate average person-to-person connections (more meaningful than all edges)
	personConnectionsQuery := `g.V().hasLabel('person').both().hasLabel('person').count()`
	personConnections := getCount(personConnectionsQuery)

	avgPersonConnections := 0.0
	if totalPersons > 0 {
		avgPersonConnections = float64(personConnections) / float64(totalPersons)
	}
	summary["avg_connections"] = avgPersonConnections

	// Get alert counts for risk calculation
	stalking, _ := r.GetStalkingPatterns()
	coconspirators, _ := r.GetCoConspirators()
	cells, _ := r.GetConnectedCells()
	totalAlerts := len(stalking) + len(coconspirators) + len(cells)
	summary["recent_alerts"] = totalAlerts

	// Multi-factor Global Risk Index (0-100 scale)
	// Factor 1: Suspect Ratio (40% weight) - Higher % of suspects = higher risk
	suspectRatio := 0.0
	if totalPersons > 0 {
		suspectRatio = float64(totalSuspects) / float64(totalPersons)
	}
	suspectScore := math.Min(1.0, suspectRatio*5.0) // 20% suspects = max score

	// Factor 2: Alert Density (30% weight) - Alerts per person
	alertDensity := 0.0
	if totalPersons > 0 {
		alertDensity = float64(totalAlerts) / float64(totalPersons)
	}
	alertScore := math.Min(1.0, alertDensity/2.0) // 2 alerts per person = max score

	// Factor 3: Network Connectivity (30% weight) - Normalized against baseline
	connectivityScore := math.Min(1.0, avgPersonConnections/20.0) // 20 connections = max score

	// Weighted combination
	globalRiskIndex := (suspectScore * 0.4) + (alertScore * 0.3) + (connectivityScore * 0.3)
	summary["avg_risk_score"] = globalRiskIndex

	// 4. Relationship Distribution for the chart
	distQuery := `g.E().label().groupCount()`
	resultSet, err := r.Client.Submit(distQuery, nil)
	if err == nil {
		results, err := resultSet.All()
		if err == nil && len(results) > 0 {
			summary["relationship_distribution"] = cleanValue(results[0].GetInterface())
		}
	}

	// 5. Top Insights
	// Top 3 Most Visited Places
	buildingQuery := `g.V().hasLabel('building', 'carpark').order().by(in('LOCATED_AT').in('VISITED').count(), desc).limit(3).project('name', 'type', 'visits').by(coalesce(values('Building_Name'), values('Name'), id())).by(label()).by(in('LOCATED_AT').in('VISITED').count())`
	bResult, err := r.Client.Submit(buildingQuery, nil)
	if err == nil {
		res, _ := bResult.All()
		if len(res) > 0 {
			summary["top_visited_places"] = cleanGremlinResult(res)
		}
	}

	// Top 3 Influential Persons
	personQuery := `g.V().hasLabel('person').order().by(both().count(), desc).limit(3).project('name', 'connections').by(coalesce(values('Name'), constant('Unknown'))).by(both().count())`
	pResult, err := r.Client.Submit(personQuery, nil)
	if err == nil {
		res, _ := pResult.All()
		if len(res) > 0 {
			summary["top_influencers"] = cleanGremlinResult(res)
		}
	}
=======
	defaultValue := func(isFloat bool) interface{} {
		if isFloat {
			return 0.0
		}
		return 0
	}
	// Simple helper that converts result to string and parses
	getValue := func(query string, isFloat bool) interface{} {
		resultSet, err := r.Client.Submit(query, nil)
		if err != nil {
			return defaultValue(isFloat)
		}

		results, err := resultSet.All()
		if err != nil {
			return defaultValue(isFloat)
		}

		if len(results) == 0 {
			return defaultValue(isFloat)
		}

		// Convert the entire result to string
		resultStr := fmt.Sprintf("%v", results)

		// Try to extract numbers from the string using regex
		re := regexp.MustCompile(`\d+\.?\d*`)
		matches := re.FindAllString(resultStr, -1)

		if len(matches) == 0 {
			return defaultValue(isFloat)
		}

		// Use the first number found
		numStr := matches[0]

		if isFloat {
			val, err := strconv.ParseFloat(numStr, 64)
			if err != nil {
				return defaultValue(isFloat)
			}
			return val
		} else {
			val, err := strconv.Atoi(numStr)
			if err != nil {
				// Try float first, then convert to int
				if fval, ferr := strconv.ParseFloat(numStr, 64); ferr == nil {
					return int(fval)
				}
				return defaultValue(isFloat)
			}
			return val
		}
	}

	// Get basic metrics
	summary["total_persons"] = getValue(`g.V().hasLabel('person').count()`, false)
	summary["total_projects"] = getValue(`g.V().hasLabel('project').count()`, false)
	summary["total_missions"] = getValue(`g.V().hasLabel('mission').count()`, false)
	summary["active_targets"] = getValue(`g.V().hasLabel('person').filter(or(outE('COMMUNICATED_WITH').count().is(gt(10)), outE('VISITED').count().is(gt(10)))).count()`, false)
	summary["high_risk_targets"] = getValue(`g.V().hasLabel('person').filter(both().hasLabel('person').count().is(gt(50))).count()`, false)
	summary["total_connections"] = getValue(`g.V().hasLabel('person').both().count().sum()`, false)

	// Calculate average connections in Go (not using Gremlin's mean())
	totalPersons, _ := summary["total_persons"].(int)
	totalConnections, _ := summary["total_connections"].(int)

	avgConnections := 0.0
	if totalPersons > 0 {
		avgConnections = float64(totalConnections) / float64(totalPersons)
	}
	summary["avg_connections"] = avgConnections

	// Calculate risk score
	avgRiskScore := 0.0
	if avgConnections > 0 {
		avgRiskScore = avgConnections / 100.0
		if avgRiskScore > 1.0 {
			avgRiskScore = 1.0
		}
	}

	summary["avg_risk_score"] = avgRiskScore
	summary["recent_alerts"] = 0
>>>>>>> a36ca16 (investigation)

	return summary, nil
}

<<<<<<< HEAD
func (r *GraphRepository) GetTopVisitedPlaces(limit int) ([]map[string]interface{}, error) {
	// Query ranks buildings and carparks by total visitation count
	query := `g.V().hasLabel('building', 'carpark').as('loc')
        .order().by(in('LOCATED_AT').in('VISITED').count(), desc)
        .limit(limit)
        .project('id', 'name', 'type', 'visits')
            .by(coalesce(values('pg_id'), id()))
            .by(coalesce(values('Building_Name'), values('Name'), constant('Unknown')))
            .by(label())
            .by(in('LOCATED_AT').in('VISITED').count())`
=======
/*
func (r *GraphRepository) GetHighRiskTargets(limit int) ([]map[string]interface{}, error) {
	query := `g.V().hasLabel('person')
        .project('id', 'name', 'risk_score', 'connections', 'recent_activity')
            .by(values('pg_id'))
            .by(coalesce(values('Name'), constant('Unknown')))
            .by(
                both().count().choose(
                    is(gt(100)),
                    constant(1.0),
                    map{it.get() / 100.0}
                )
            )
            .by(both().count())
            .by(
                out('COMMUNICATED_WITH', 'VISITED')
                .limit(5)
                .project('vertex_id', 'vertex_label', 'vertex_properties')
                    .by(values('pg_id'))
                    .by(label())
                    .by(valueMap())
                .fold()
            )
        .order().by(select('risk_score'), desc)
        .limit(limit)`
>>>>>>> a36ca16 (investigation)

	bindings := map[string]interface{}{"limit": limit}
	resultSet, err := r.Client.Submit(query, bindings)
	if err != nil {
		return nil, err
	}
	results, err := resultSet.All()
	if err != nil {
		return nil, err
	}
	return cleanGremlinResult(results), nil
}*/

<<<<<<< HEAD
func (r *GraphRepository) GetTopInfluencers(limit int) ([]map[string]interface{}, error) {
	query := `g.V().hasLabel('person').order().by(both().count(), desc).limit(limit)
        .project('id', 'name', 'connections')
            .by(coalesce(values('pg_id'), id()))
            .by(coalesce(values('Name'), constant('Unknown')))
            .by(both().count())`

	bindings := map[string]interface{}{"limit": limit}
	resultSet, err := r.Client.Submit(query, bindings)
	if err != nil {
		return nil, err
	}
	results, err := resultSet.All()
	if err != nil {
		return nil, err
	}
	return cleanGremlinResult(results), nil
}

/*
=======
>>>>>>> a36ca16 (investigation)
func (r *GraphRepository) GetHighRiskTargets(limit int) ([]map[string]interface{}, error) {
	query := `g.V().hasLabel('person')
        .project('id', 'name', 'risk_score', 'connections', 'recent_activity')
            .by(values('pg_id'))
            .by(coalesce(values('Name'), constant('Unknown')))
            .by(
                both().count().choose(
                    is(gt(100)),
<<<<<<< HEAD
                    constant(1.0),
                    map{it.get() / 100.0}
=======
                    constant('1.0'),
                    map{ (it.get() / 100.0).toString() }
>>>>>>> a36ca16 (investigation)
                )
            )
            .by(both().count())
            .by(
                out('COMMUNICATED_WITH', 'VISITED')
                .limit(5)
                .project('vertex_id', 'vertex_label', 'vertex_properties')
                    .by(values('pg_id'))
                    .by(label())
                    .by(valueMap())
                .fold()
            )
        .order().by(select('risk_score'), desc)
        .limit(limit)`
<<<<<<< HEAD

	bindings := map[string]interface{}{"limit": limit}
	resultSet, err := r.Client.Submit(query, bindings)
	if err != nil {
		return nil, err
	}
	results, err := resultSet.All()
	if err != nil {
		return nil, err
	}
	return cleanGremlinResult(results), nil
}*/

func (r *GraphRepository) GetHighRiskTargets(limit int) ([]map[string]interface{}, error) {
	// Get all persons with their basic metrics
	query := `g.V().hasLabel('person')
        .project('id', 'name', 'connections', 'is_suspect', 'recent_activity')
            .by(values('pg_id'))
            .by(coalesce(values('Name'), constant('Unknown')))
            .by(both().hasLabel('person').count())
            .by(coalesce(values('is_suspect'), constant(false)))
            .by(
                out('COMMUNICATED_WITH', 'VISITED')
                .limit(5)
                .project('vertex_id', 'vertex_label', 'vertex_properties')
                    .by(values('pg_id'))
                    .by(label())
                    .by(valueMap())
                .fold()
            )`
=======
>>>>>>> a36ca16 (investigation)

	bindings := map[string]interface{}{"limit": limit}
	resultSet, err := r.Client.Submit(query, bindings)
	if err != nil {
		return nil, err
	}
	results, err := resultSet.All()
	if err != nil {
		return nil, err
	}

<<<<<<< HEAD
	// Get alert data for risk calculation
	stalkingPatterns, _ := r.GetStalkingPatterns()
	coConspirators, _ := r.GetCoConspirators()
	connectedCells, _ := r.GetConnectedCells()

	// Build alert involvement map
	alertInvolvement := make(map[string]int)
	for _, pattern := range stalkingPatterns {
		if id, ok := pattern["stalker_id"].(string); ok {
			alertInvolvement[id]++
		}
	}
	for _, group := range coConspirators {
		if id, ok := group["person_id"].(string); ok {
			alertInvolvement[id]++
		}
	}
	for _, cell := range connectedCells {
		if members, ok := cell["members"].([]interface{}); ok {
			for _, member := range members {
				if memberMap, ok := member.(map[string]interface{}); ok {
					if id, ok := memberMap["id"].(string); ok {
						alertInvolvement[id]++
					}
				}
			}
		}
	}

	// Process results and calculate risk scores
	var targets []map[string]interface{}
	for _, res := range results {
		resultMap := ConvertGremlinResultToMap(res)
		if resultMap == nil {
			continue
		}

		// Extract metrics
		connections := 0
		if conn, ok := resultMap["connections"].(int); ok {
			connections = conn
		} else if conn, ok := resultMap["connections"].(int64); ok {
			connections = int(conn)
		}

		isSuspect := false
		if suspect, ok := resultMap["is_suspect"].(bool); ok {
			isSuspect = suspect
		} else if suspect, ok := resultMap["is_suspect"].(string); ok {
			isSuspect = suspect == "true"
		}

		personID := ""
		if id, ok := resultMap["id"].(string); ok {
			personID = id
		}

		alerts := alertInvolvement[personID]

		// Multi-factor risk score calculation
		// Factor 1: Suspect status (40% weight)
		suspectScore := 0.0
		if isSuspect {
			suspectScore = 1.0
		}

		// Factor 2: Alert involvement (30% weight)
		alertScore := math.Min(1.0, float64(alerts)/3.0) // 3+ alerts = max score

		// Factor 3: Network centrality (30% weight)
		// Use logarithmic scale for connections to avoid maxing out
		centralityScore := 0.0
		if connections > 0 {
			centralityScore = math.Min(1.0, math.Log10(float64(connections)+1)/3.0) // log10(1000) ≈ 3
		}

		// Weighted combination
		riskScore := (suspectScore * 0.4) + (alertScore * 0.3) + (centralityScore * 0.3)

		resultMap["risk_score"] = fmt.Sprintf("%.2f", riskScore)
		resultMap["connections"] = connections
		targets = append(targets, resultMap)
	}

	// Sort by risk score descending
	sort.Slice(targets, func(i, j int) bool {
		scoreI, _ := strconv.ParseFloat(targets[i]["risk_score"].(string), 64)
		scoreJ, _ := strconv.ParseFloat(targets[j]["risk_score"].(string), 64)
		return scoreI > scoreJ
	})

	// Limit results
	if len(targets) > limit {
		targets = targets[:limit]
	}

	return targets, nil
=======
	// Convert []*gremlingo.Result to []map[string]interface{}
	var convertedResults []map[string]interface{}
	for _, res := range results {
		// Convert the result to a map[string]interface{}
		resultMap := ConvertGremlinResultToMap(res)
		if resultMap != nil {
			convertedResults = append(convertedResults, resultMap)
		}
	}

	// Process the converted results
	return processResults(convertedResults), nil
>>>>>>> a36ca16 (investigation)
}

// ConvertGremlinResultToMap converts a gremlingo.Result to map[string]interface{}
func ConvertGremlinResultToMap(res *gremlingo.Result) map[string]interface{} {
	// Try to get the raw data from the result
	// This depends on your gremlingo library version
	var rawData interface{}

	// Method 1: Try to access via type assertion
	if res == nil {
		return nil
	}

	// Use reflection to access the internal data
	val := reflect.ValueOf(res).Elem()

	// Look for a field that might contain the data
	for i := 0; i < val.NumField(); i++ {
		field := val.Field(i)
		if field.CanInterface() {
			fieldInterface := field.Interface()
			// Check if this field looks like our data
			switch v := fieldInterface.(type) {
			case map[string]interface{}, map[interface{}]interface{}, []interface{}:
				rawData = v
<<<<<<< HEAD
=======
				break
>>>>>>> a36ca16 (investigation)
			}
		}
	}

	if rawData == nil {
		// If we can't find it via reflection, try to use the result directly
		// Some versions of gremlingo might store the data differently
		rawData = res
	}

	// Now convert whatever we got to map[string]interface{}
	return convertToMapStringInterface(rawData)
}

// convertToMapStringInterface recursively converts interface{} to map[string]interface{}
func convertToMapStringInterface(data interface{}) map[string]interface{} {
	if data == nil {
		return nil
	}

	result := make(map[string]interface{})

	switch v := data.(type) {
	case map[string]interface{}:
		// Already the right type, but need to process nested values
		for key, value := range v {
			result[key] = convertValue(value)
		}
		return result

	case map[interface{}]interface{}:
		// Convert map[interface{}]interface{} to map[string]interface{}
		for key, value := range v {
			if keyStr, ok := key.(string); ok {
				result[keyStr] = convertValue(value)
			} else if keyStr, ok := key.(fmt.Stringer); ok {
				result[keyStr.String()] = convertValue(value)
			} else {
				// Convert any other type to string
				result[fmt.Sprintf("%v", key)] = convertValue(value)
			}
		}
		return result

	default:
		// Try to marshal/unmarshal as a last resort
		jsonBytes, err := json.Marshal(v)
		if err != nil {
			// If marshaling fails, try to convert to string
			return map[string]interface{}{"value": fmt.Sprintf("%v", v)}
		}

		var temp map[string]interface{}
		if err := json.Unmarshal(jsonBytes, &temp); err == nil {
			// Recursively process the unmarshaled data
			for key, value := range temp {
				result[key] = convertValue(value)
			}
		}
		return result
	}
}

// convertValue recursively converts values to JSON-serializable types
func convertValue(value interface{}) interface{} {
	if value == nil {
		return nil
	}

	switch v := value.(type) {
	/*case map[string]interface{}:
	result := make(map[string]interface{})
	for key, val := range v {
		result[key] = convertValue(val)
	}
	return result*/

	case map[interface{}]interface{}:
		result := make(map[string]interface{})
		for key, val := range v {
			var keyStr string
			switch k := key.(type) {
			case string:
				keyStr = k
			case fmt.Stringer:
				keyStr = k.String()
			default:
				keyStr = fmt.Sprintf("%v", key)
			}
			result[keyStr] = convertValue(val)
		}
		return result

	case []interface{}:
		result := make([]interface{}, len(v))
		for i, item := range v {
			result[i] = convertValue(item)
		}
		return result

	case []map[string]interface{}:
		result := make([]interface{}, len(v))
		for i, item := range v {
			result[i] = convertValue(item)
		}
		return result

	case []map[interface{}]interface{}:
		result := make([]interface{}, len(v))
		for i, item := range v {
			result[i] = convertValue(item)
		}
		return result

	// Handle BigDecimal type if present
	case map[string]interface{}:
		// Check if it's a BigDecimal
		if unscaled, ok1 := v["UnscaledValue"]; ok1 {
			if scale, ok2 := v["Scale"]; ok2 {
				// Convert BigDecimal to float
				var unscaledFloat, scaleFloat float64

				switch u := unscaled.(type) {
				case float64:
					unscaledFloat = u
				case int64:
					unscaledFloat = float64(u)
				case int:
					unscaledFloat = float64(u)
				case float32:
					unscaledFloat = float64(u)
				default:
					// Try to convert
					unscaledFloat, _ = strconv.ParseFloat(fmt.Sprintf("%v", u), 64)
				}

				switch s := scale.(type) {
				case float64:
					scaleFloat = s
				case int64:
					scaleFloat = float64(s)
				case int:
					scaleFloat = float64(s)
				case float32:
					scaleFloat = float64(s)
				default:
					// Try to convert
					scaleFloat, _ = strconv.ParseFloat(fmt.Sprintf("%v", s), 64)
				}

				return unscaledFloat * math.Pow10(-int(scaleFloat))
			}
		}
		// Not a BigDecimal, process recursively
		result := make(map[string]interface{})
		for key, val := range v {
			result[key] = convertValue(val)
		}
		return result

	default:
		// Return primitive types as-is
		return v
	}
}

func processResults(results []map[string]interface{}) []map[string]interface{} {
	for i, result := range results {
		// Convert string risk_score to float if needed
		if riskStr, ok := result["risk_score"].(string); ok {
			if riskFloat, err := strconv.ParseFloat(riskStr, 64); err == nil {
				results[i]["risk_score"] = riskFloat
			}
		}

		// Handle BigDecimal if still present
		if riskMap, ok := result["risk_score"].(map[string]interface{}); ok {
			if unscaled, ok1 := riskMap["UnscaledValue"].(float64); ok1 {
				if scale, ok2 := riskMap["Scale"].(float64); ok2 {
					results[i]["risk_score"] = unscaled * math.Pow10(-int(scale))
				}
			} else if unscaled, ok1 := riskMap["UnscaledValue"].(int64); ok1 {
				if scale, ok2 := riskMap["Scale"].(int64); ok2 {
					results[i]["risk_score"] = float64(unscaled) * math.Pow10(-int(scale))
				}
			}
		}
	}
	return results
}

func (r *GraphRepository) GetNetworkOverview() (map[string]interface{}, error) {
	overview := make(map[string]interface{})
	defaultNumeric := func(isFloat bool) interface{} {
		if isFloat {
			return 0.0
		}
		return 0
	}

	// Helper function to extract numeric values
	extractNumeric := func(query string, isFloat bool) interface{} {
		resultSet, err := r.Client.Submit(query, nil)
		if err != nil {
			return defaultNumeric(isFloat)
		}

		results, err := resultSet.All()
		if err != nil {
			return defaultNumeric(isFloat)
		}

		if len(results) == 0 {
			return defaultNumeric(isFloat)
		}

		// Convert result to string and extract numbers
		resultStr := fmt.Sprintf("%v", results)
		re := regexp.MustCompile(`\d+\.?\d*`)
		matches := re.FindAllString(resultStr, -1)

		if len(matches) == 0 {
			return defaultNumeric(isFloat)
		}

		// Parse the first number found
		numStr := matches[0]

		if isFloat {
			if val, err := strconv.ParseFloat(numStr, 64); err == nil {
				return val
			}
		} else {
			if val, err := strconv.Atoi(numStr); err == nil {
				return val
			}
			// Try parsing as float and converting to int
			if fval, err := strconv.ParseFloat(numStr, 64); err == nil {
				return int(fval)
			}
		}

		return defaultNumeric(isFloat)
	}

	// 1. Total nodes and edges
	totalNodes := extractNumeric(`g.V().count()`, false)
	totalEdges := extractNumeric(`g.E().count()`, false)

	overview["total_nodes"] = totalNodes
	overview["total_edges"] = totalEdges

	// 2. Calculate derived metrics
	totalNodesInt, _ := totalNodes.(int)
	totalEdgesInt, _ := totalEdges.(int)

	// Average degree
	avgDegree := 0.0
	if totalNodesInt > 0 {
		avgDegree = (2.0 * float64(totalEdgesInt)) / float64(totalNodesInt)
	}
	overview["avg_degree"] = avgDegree

	// Graph density
	if totalNodesInt > 1 {
		density := (2.0 * float64(totalEdgesInt)) / (float64(totalNodesInt) * float64(totalNodesInt-1))
		overview["density"] = density
	} else {
		overview["density"] = 0.0
	}

	// 3. Connected persons (social connections)
	connectedPersons := extractNumeric(`g.V().hasLabel('person').both().hasLabel('person').dedup().count()`, false)
	overview["connected_persons"] = connectedPersons

	// 4. Node type distribution
	nodeTypesQuery := `g.V().groupCount().by(label)`
	resultSet, err := r.Client.Submit(nodeTypesQuery, nil)
	if err == nil {
		results, err := resultSet.All()
		if err == nil {
			cleaned := cleanGremlinResult(results)
			if len(cleaned) > 0 {
				overview["node_types"] = cleaned[0]
			} else {
				overview["node_types"] = make(map[string]interface{})
			}
		} else {
			overview["node_types"] = make(map[string]interface{})
		}
	} else {
		overview["node_types"] = make(map[string]interface{})
	}

	// 5. Edge type distribution
	edgeTypesQuery := `g.E().groupCount().by(label)`
	resultSet, err = r.Client.Submit(edgeTypesQuery, nil)
	if err == nil {
		results, err := resultSet.All()
		if err == nil {
			cleaned := cleanGremlinResult(results)
			if len(cleaned) > 0 {
				overview["edge_types"] = cleaned[0]
			} else {
				overview["edge_types"] = make(map[string]interface{})
			}
		} else {
			overview["edge_types"] = make(map[string]interface{})
		}
	} else {
		overview["edge_types"] = make(map[string]interface{})
	}

	return overview, nil
}

func (r *GraphRepository) GetRecentInvestigations(limit int) ([]map[string]interface{}, error) {
	// This would typically come from an investigations log/table
	// For now, we'll return recent high-activity persons
	query := `g.V().hasLabel('person').as('p')
        .where(outE('COMMUNICATED_WITH', 'VISITED').count().is(gt(5)))
        .project('person_id', 'name', 'last_activity', 'activity_count', 'risk_level')
            .by(values('pg_id'))
            .by(coalesce(values('Name'), constant('Unknown')))
            .by(coalesce(
                outE('COMMUNICATED_WITH').values('date_of_call').max(),
                outE('VISITED').values('Start_Date').max(),
                constant('N/A')
            ))
            .by(outE('COMMUNICATED_WITH', 'VISITED').count())
            .by(choose(both().count().is(gt(20)), 
                constant('high'),
                choose(both().count().is(gt(10)),
                    constant('medium'),
                    constant('low'))))
        .order().by(select('last_activity'), desc)
        .limit(limit)`

	bindings := map[string]interface{}{"limit": limit}
	resultSet, err := r.Client.Submit(query, bindings)
	if err != nil {
		return nil, err
	}
	results, err := resultSet.All()
	if err != nil {
		return nil, err
	}
	return cleanGremlinResult(results), nil
}

// RefreshCentralityScores performs a batch [Prerun] task to calculate and save
// centrality metrics as properties on each person vertex.
func (r *GraphRepository) RefreshCentralityScores() error {
	// This query iterates through all people and saves their current scores.
	// We use propertyMap() for the multi-property update.
	query := `g.V().hasLabel('person').as('p')
		.property('centrality_total', both().count())
		.property('centrality_social', both('HAS_RELATIONSHIP', 'IS_TARGET_OF').hasLabel('person_relationship').both('HAS_RELATIONSHIP', 'IS_TARGET_OF').hasLabel('person').where(neq('p')).dedup().count())
		.property('centrality_comm', outE('COMMUNICATED_WITH').count())
		.property('centrality_activity', outE('VISITED', 'WORKS_ON').count())
		.iterate()`

	_, err := r.Client.Submit(query, nil)
	return err
}

// GetCentralityAnalysis reads pre-calculated centrality metrics for maximum API performance.
func (r *GraphRepository) GetCentralityAnalysis() ([]map[string]interface{}, error) {
	// Optimization: Instead of counting, we now just read the properties.
	// coalesce() is used to return 0 if the Prerun task hasn't been run yet for a node.
	query := `g.V().hasLabel('person').project('person_id', 'name', 'total_degree', 'social_degree', 'communication_degree', 'activity_degree')
		.by(values('pg_id'))
		.by(coalesce(values('Name'), constant('Unknown')))
		.by(coalesce(values('centrality_total'), constant(0)))
		.by(coalesce(values('centrality_social'), constant(0)))
		.by(coalesce(values('centrality_comm'), constant(0)))
		.by(coalesce(values('centrality_activity'), constant(0)))
		.order().by(select('total_degree'), desc)`

	resultSet, err := r.Client.Submit(query, nil)
	if err != nil {
		return nil, err
	}
	results, err := resultSet.All()
	if err != nil {
		return nil, err
	}
	return cleanGremlinResult(results), nil
}

func (r *GraphRepository) GetCentralityInsights() (map[string]interface{}, error) {
	query := `g.V().hasLabel('person').values('centrality_total').fold().as('all_scores')
		.project('average_centrality', 'top_nodes', 'risk_context')
		.by(select('all_scores').unfold().mean())
		.by(g.V().hasLabel('person').order().by('centrality_total', desc).limit(5)
			.project('name', 'score').by(coalesce(values('Name'), constant('Unknown'))).by(values('centrality_total')).fold())
		.by(g.V().hasLabel('person').order().by('centrality_total', desc).limit(10)
			.groupCount().by(coalesce(values('Nationality'), constant('Unknown')))
			.order(local).by(values, desc).limit(1).select(keys).unfold())`

	resultSet, err := r.Client.Submit(query, nil)
	if err != nil {
		return nil, err
	}
	results, err := resultSet.All()
	if err != nil {
		return nil, err
	}

	cleaned := cleanValue(results[0].GetInterface())
	if mapVal, ok := cleaned.(map[string]interface{}); ok {
		return mapVal, nil
	}
	return nil, nil
}

// RefreshClusteringCoefficient calculates the Clustering Coefficient (cliquishness)
// for each person and saves it to the vertex.
func (r *GraphRepository) RefreshClusteringCoefficient() error {
	// We project the vertex and its neighbor counts into a 'data' map first.
	// This ensures variables 'k' and 'e' are safely scoped and accessible to the math() step.
	query := `g.V().hasLabel('person').as('p')
		.project('v', 'k', 'e')
			.by(identity())
			.by(both('HAS_RELATIONSHIP', 'IS_TARGET_OF').hasLabel('person_relationship').both('HAS_RELATIONSHIP', 'IS_TARGET_OF').hasLabel('person').where(neq('p')).dedup().count())
			.by(
				both('HAS_RELATIONSHIP', 'IS_TARGET_OF').hasLabel('person_relationship').both('HAS_RELATIONSHIP', 'IS_TARGET_OF').hasLabel('person').where(neq('p')).dedup().as('n1')
				.aggregate('S')
				.select('n1').both('HAS_RELATIONSHIP', 'IS_TARGET_OF').hasLabel('person_relationship').both('HAS_RELATIONSHIP', 'IS_TARGET_OF').hasLabel('person').where(within('S')).where(neq('n1'))
				.count()
			)
		.as('data')
		.select('v')
		.property('clustering_coeff', 
			choose(
				select('data').select('k').is(gt(1)),
				select('data').math('e / (k * (k - 1))'),
				constant(0.0)
			)
		).iterate()`

	_, err := r.Client.Submit(query, nil)
	return err
}

// GetClusteringCoefficient returns the pre-calculated CC scores.
func (r *GraphRepository) GetClusteringCoefficient() ([]map[string]interface{}, error) {
	query := `g.V().hasLabel('person').project('person_id', 'name', 'clustering_coefficient')
		.by(values('pg_id'))
		.by(coalesce(values('Name'), constant('Unknown')))
		.by(coalesce(values('clustering_coeff'), constant(0.0)))
		.order().by(select('clustering_coefficient'), desc)`

	resultSet, err := r.Client.Submit(query, nil)
	if err != nil {
		return nil, err
	}
	results, err := resultSet.All()
	if err != nil {
		return nil, err
	}
	return cleanGremlinResult(results), nil
}

// GetShortestPath finds the sequence of nodes and edges between two individuals
func (r *GraphRepository) GetShortestPath(sourceID, targetID string, maxDepth int) ([]map[string]interface{}, error) {
	// Switched back to Oltp-compatible repeat().until() traversal.
	// Note: ShortestPath() step requires a GraphComputer which is not available in this environment.
	// We use bothE().otherV() to ensure edges are captured in the path result.
	query := `g.V().has('person', 'pg_id', source).
		until(has('person', 'pg_id', target).or().loops().is(gte(depth))).
		repeat(bothE().otherV().simplePath()).
		has('person', 'pg_id', target).
		path().
		limit(1).
		unfold().
		project('type', 'id', 'label', 'properties')
			.by(choose(has('pg_id'), constant('vertex'), constant('edge')))
			.by(choose(has('pg_id'), values('pg_id'), label()))
			.by(label())
			.by(choose(has('pg_id'), 
				valueMap(), 
				project('from', 'to', 'edge_type')
					.by(coalesce(outV().values('pg_id'), id()))
					.by(coalesce(inV().values('pg_id'), id()))
					.by(label())
			))
		.fold()`

	bindings := map[string]interface{}{
		"source": sourceID,
		"target": targetID,
		"depth":  maxDepth,
	}

	resultSet, err := r.Client.Submit(query, bindings)
	if err != nil {
		return nil, err
	}

	results, err := resultSet.All()
	if err != nil {
		return nil, err
	}

	// cleanGremlinResult ensures the output matches the expected API format
	return cleanGremlinResult(results), nil
}

// UpdatePersonProperty updates a boolean property for a person vertex
func (r *GraphRepository) UpdatePersonProperty(personID string, property string, value bool) error {
	// Removing Cardinality.SINGLE to avoid type mismatch between JanusGraph and TinkerPop cardinality classes in script engine.
	// Relying on schema definition (typically SINGLE for standard properties) to handle overwrite.
	query := fmt.Sprintf("g.V().has('person', 'pg_id', targetID).property('%s', propVal).iterate()", property)
	bindings := map[string]interface{}{
		"targetID": personID,
		"propVal":  value,
	}
	_, err := r.Client.Submit(query, bindings)
	return err
}

// Phase 1: Vehicles with DynList lookup
func (r *GraphRepository) GetPersonVehicles(personID string) ([]map[string]interface{}, error) {
	// Optimally fetches Person -> Vehicle and joins with DynList for Model and Make
	query := `g.V().has('person', 'pg_id', targetID).limit(1).as('p')
		.outE('OWNS_VEHICLE').as('e')
		.inV().as('v')
		.project('p', 'e', 'v', 'model', 'make')
		.by(select('p').valueMap(true))
		.by(select('e').valueMap())
		.by(select('v').valueMap(true))
		.by(coalesce(
            select('v').values('Model').fold().unfold().as('m_id')
            .V().hasLabel('dyn_list').has('pg_id', __.select('m_id')).has('list_type', 'Car_Model').values('Value'),
            constant(null)
        ))
		.by(coalesce(
            select('v').values('Make').fold().unfold().as('mk_id')
            .V().hasLabel('dyn_list').has('pg_id', __.select('mk_id')).has('list_type', 'Car_Make').values('Value'),
            constant(null)
        ))`

	bindings := map[string]interface{}{"targetID": personID}
	resultSet, err := r.Client.Submit(query, bindings)
	if err != nil {
		return nil, err
	}
	results, err := resultSet.All()
	if err != nil {
		return nil, err
	}
	return cleanGremlinResult(results), nil
}
