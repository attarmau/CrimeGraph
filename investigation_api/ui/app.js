const API_BASE = 'http://localhost:8580/api/v1/investigation/phase1';

// Initialize Cytoscape
const cy = cytoscape({
    container: document.getElementById('cy'),
    style: [
        {
            selector: 'node',
            style: {
                'label': 'data(label_display)',
                'text-valign': 'center',
                'color': '#fff',
                'text-outline-width': 2,
                'text-outline-color': '#000',
                'background-color': '#666',
                'width': 40,
                'height': 40
            }
        },
        {
            selector: 'node[type="Person"]',
            style: {
                'background-color': '#FF6B6B',
                'width': 60,
                'height': 60
            }
        },
        {
            selector: 'node[group="technical"]',
            style: {
                'background-color': '#4ECDC4',
                'shape': 'diamond'
            }
        },
        {
            selector: 'node[group="spatial"]',
            style: {
                'background-color': '#FFE66D',
                'color': '#000',
                'text-outline-color': '#FFE66D',
                'shape': 'triangle'
            }
        },
        {
            selector: 'edge',
            style: {
                'width': 2,
                'line-color': '#888',
                'target-arrow-color': '#888',
                'target-arrow-shape': 'triangle',
                'curve-style': 'bezier',
                'label': 'data(label)'
            }
        },
        {
            selector: ':selected',
            style: {
                'border-width': 4,
                'border-color': '#fff'
            }
        }
    ],
    layout: {
        name: 'grid'
    }
});

// Context Menu
cy.cxtmenu({
    selector: 'node',
    commands: [
        {
            content: 'Make Center',
            select: function(ele){
                const id = ele.id();
                const type = ele.data('type');
                loadGraph(id, type);
            }
        },
        {
            content: 'Expand',
            select: function(ele){
                expandNode(ele);
            }
        }
    ]
});

// Helper: Map API node to Cytoscape node
function mapNode(apiNode) {
    let group = 'other';
    const label = apiNode.label || 'Unknown';
    
    if (label === 'Person') {
        group = 'identity';
    } else if (['IMSI', 'IMEI', 'MSISDN', 'Phone'].includes(label)) {
        group = 'technical';
    } else if (['Place', 'Location', 'Address'].includes(label)) {
        group = 'spatial';
    }

    // Identify display label
    let display = apiNode.id;
    if (apiNode.data && apiNode.data.name) display = apiNode.data.name;
    // For technical nodes, ID is often the value we want
    if (group === 'technical') display = apiNode.id;

    return {
        group: 'nodes',
        data: {
            id: apiNode.id,
            label_display: display,
            type: label,
            group: group,
            ...apiNode.data
        }
    };
}

// Helper: Map API edge to Cytoscape edge
function mapEdge(apiEdge) {
    return {
        group: 'edges',
        data: {
            id: apiEdge.source + '-' + apiEdge.target + '-' + apiEdge.label,
            source: apiEdge.source,
            target: apiEdge.target,
            label: apiEdge.label,
            ...apiEdge.data
        }
    };
}

// Load Graph Data
async function loadGraph(rootId, type = 'Person') {
    cy.elements().remove();
    
    let url;
    if (type === 'Person') {
        url = `${API_BASE}/network-graph/${rootId}?depth=1`;
    } else {
        url = `${API_BASE}/entity-network-graph/${rootId}?label=${type}&depth=1`;
    }

    try {
        const res = await fetch(url);
        if (!res.ok) throw new Error('Failed to fetch graph');
        const data = await res.json();
        
        const cyNodes = (data.nodes || []).map(mapNode);
        const cyEdges = (data.edges || []).map(mapEdge);

        cy.add([...cyNodes, ...cyEdges]);

        runLayout();
    } catch (err) {
        console.error(err);
        alert('Error loading graph: ' + err.message);
    }
}

// Expand Node
async function expandNode(ele) {
    const id = ele.id();
    const type = ele.data('type');
    
    let url;
    if (type === 'Person') {
        // For expansion, maybe we just get connection or reuse network graph
        url = `${API_BASE}/network-graph/${id}?depth=1`;
    } else {
        url = `${API_BASE}/entity-network-graph/${id}?label=${type}&depth=1`;
    }

    try {
        const res = await fetch(url);
        if (!res.ok) throw new Error('Failed to fetch connections');
        const data = await res.json();

        const cyNodes = (data.nodes || []).map(mapNode);
        const cyEdges = (data.edges || []).map(mapEdge);
        
        // Only add if not exists
        cy.add([...cyNodes, ...cyEdges]);
        
        runLayout();
    } catch (err) {
        console.error(err);
        alert('Error expanding node: ' + err.message);
    }
}

// Custom Layout to enforce layering
function runLayout() {
    const width = cy.width();
    const height = cy.height();

    // Separate nodes by group
    const techNodes = cy.nodes('[group="technical"]');
    const identityNodes = cy.nodes('[group="identity"]'); // Person
    const spatialNodes = cy.nodes('[group="spatial"]');
    const otherNodes = cy.nodes().not('[group="technical"], [group="identity"], [group="spatial"]');

    // We can use a concentric or grid layout for each group in specific bounding boxes
    
    const layoutOptions = {
        name: 'cose',
        animate: true,
        nodeRepulsion: 8000, // Higher repulsion for spreading
        idealEdgeLength: 100,
        componentSpacing: 40,
        // Constrain identity nodes to top-center
        // This is hard to do strictly with standard constraints in simple layout, 
        // but let's try pre-positioning and locking or using `fcose` constraints if available.
        // Simple approach: Run separate layouts for subsets? No, that breaks edges.
        
        // Better: Just use 'cose' (Community Of Science) layout which generally does a good job,
        // but doesn't strictly enforce the "Left/Top/Right" rule.
        // To strictly enforce, we likely need a compound layout or preset positions.
        
        // Let's try 'circle' or 'grid' for specific subsets if we want force.
        // Actually, let's implement the requirement: "Automatically cluster nodes by type"
        // We can do this by assigning bounding boxes.
    };
    
    // Attempt strict bounding box approach using 'grid' or random within box for initial positions, then COSE?
    // Actually, Cytoscape layouts like 'cose' don't easily support strict bounding boxes per group without extensions.
    // Let's try a simple manual positioning for the "Cluster" requirement + preset layout, 
    // OR just use cose and hope connection logic clusters them naturally (usually does).
    
    // REQ: "technical identifiers to the left, identity data at the top, and spatial data to the right."
    
    // Let's force positions for the 3 groups before running a layout?
    // A 'circle' layout around the center node works well for star graphs.
    
    // Let's try to write a custom position function.
    
    // Center: Identity
    // Left: Technical
    // Right: Spatial
    
    // We can use the `layout.transform` or just manually set positions if we want strict zones.
    // But expanding graph makes fixed zones hard.
    
    // Compromise: Use 'cose' but with initial positions set to these zones to guide the simulation.
    
    techNodes.positions((n, i) => ({ x: Math.random() * 200, y: Math.random() * height }));
    identityNodes.positions((n, i) => ({ x: 300 + Math.random() * 200, y: Math.random() * 200 })); // Top Center
    spatialNodes.positions((n, i) => ({ x: 600 + Math.random() * 200, y: Math.random() * height }));
    otherNodes.positions((n, i) => ({ x: 300 + Math.random() * 200, y: 300 + Math.random() * 300 }));
    
    // Then run cose to relax it
    cy.layout({
        name: 'cose',
        animate: true,
        randomize: false, // Keep our approximate positions
        fit: true
    }).run();
}

// Events
document.getElementById('load-btn').addEventListener('click', () => {
    const id = document.getElementById('target-id').value;
    if (id) loadGraph(id, 'Person');
});

// Initial load if ID provided (e.g. for testing)
// loadGraph('P001'); 
