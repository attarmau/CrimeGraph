package repository

import (
	"fmt"

	gremlingo "github.com/apache/tinkerpop/gremlin-go/v3/driver"
)

// cleanGremlinResult ensures that all maps in the result have string keys
// and reshapes Vertex-like structures to match the Python API format.
func cleanGremlinResult(results []*gremlingo.Result) []map[string]interface{} {
	finalResults := make([]map[string]interface{}, 0, len(results))
	for _, r := range results {
		val := r.GetInterface()
		cleaned := cleanValue(val)

		if mapVal, ok := cleaned.(map[string]interface{}); ok {
			finalResults = append(finalResults, mapVal)
		} else {
			finalResults = append(finalResults, map[string]interface{}{"value": cleaned})
		}
	}
	return finalResults
}

// cleanValue recursively walks through and reshapes the data.
func cleanValue(v interface{}) interface{} {
	switch val := v.(type) {
	case map[interface{}]interface{}:
		return cleanAndReshapeMap(val)
	case map[string]interface{}:
		// Already string map, but might need reshaping deeper down
		// This case might not happen often with Gremlin driver raw output, but good to handle
		newMap := make(map[string]interface{})
		for k, v := range val {
			newMap[k] = cleanValue(v)
		}
		return reshapeIfVertex(newMap)
	case []interface{}:
		newList := make([]interface{}, len(val))
		for i, item := range val {
			newList[i] = cleanValue(item)
		}
		return newList
	default:
		return val
	}
}

// cleanAndReshapeMap converts interface{} keys to strings and tries to reshape.
func cleanAndReshapeMap(val map[interface{}]interface{}) interface{} {
	newMap := make(map[string]interface{})
	for k, v := range val {
		strKey := fmt.Sprintf("%v", k)
		newMap[strKey] = cleanValue(v)
	}
	return reshapeIfVertex(newMap)
}

// reshapeIfVertex detects if the map looks like a Gremlin result (e.g. valueMap)
// and ensures single-element slices are unwrapped.
// If it has id/label (Vertex), it move components into a "properties" sub-object.
func reshapeIfVertex(m map[string]interface{}) map[string]interface{} {
	// First, unwrap all the slices in the map regardless of whether it's a vertex
	unwrapped := make(map[string]interface{})
	for k, v := range m {
		if sliceVal, ok := v.([]interface{}); ok && len(sliceVal) == 1 {
			unwrapped[k] = sliceVal[0]
		} else {
			unwrapped[k] = v
		}
	}

	// Now check if it's a "standard" vertex structure (id and label present)
	_, hasID := unwrapped["id"]
	_, hasLabel := unwrapped["label"]

	// If it doesn't have ID/Label, it's probably an edge valueMap or a projection.
	if !hasID || !hasLabel {
		return unwrapped
	}

	// If it already has "properties" and looks like a vertex, it's already correctly shaped.
	if _, hasPropsKey := unwrapped["properties"]; hasPropsKey {
		return unwrapped
	}

	newMap := make(map[string]interface{})
	properties := make(map[string]interface{})
	hasProps := false

	for k, v := range unwrapped {
		if k == "id" || k == "label" {
			newMap[k] = v
			continue
		}
		// Move to properties
		properties[k] = v
		hasProps = true
	}

	if hasProps {
		newMap["properties"] = properties
		return newMap
	}

	return unwrapped
}
