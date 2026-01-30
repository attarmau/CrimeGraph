const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8056/api/v1";

export async function fetchApi(endpoint: string, method: string = "GET", body?: any) {
    try {
        const options: RequestInit = { method };
        if (body) {
            options.headers = { "Content-Type": "application/json" };
            options.body = JSON.stringify(body);
        }
        const response = await fetch(`${API_BASE_URL}${endpoint}`, options);
        if (!response.ok) {
            throw new Error(`API Error: ${response.statusText}`);
        }
        return await response.json();
    } catch (error) {
        console.warn(`Fetch failed for ${endpoint}, using mock data if available.`, error);

        // ... (remaining mock logic)

        // Simple mock routing
        if (endpoint.includes("/dashboard/summary")) {
            return { total_persons: 2482, total_relationships: 18902 };
        }
        if (endpoint.includes("/dashboard/high-risk-targets")) {
            return [
                { id: "1", pg_id: "P-101", name: "Ken Serizawa", risk_score: 0.92 },
                { id: "2", pg_id: "P-102", name: "S. Watanabe", risk_score: 0.85 },
                { id: "3", pg_id: "P-103", name: "M. Tanaka", risk_score: 0.78 },
            ];
        }
        if (endpoint.includes("/investigation/phase1/network-graph")) {
            return {
                vertices: [{ id: "1", name: "Ken Serizawa", label: "person", properties: { risk_score: 0.92, Name: "Ken Serizawa" } }],
                edges: []
            };
        }
        if (endpoint.includes("/settings/node-configs")) {
            return []; // Return empty config array to suppress error
        }

        if (endpoint.includes("/investigation/phase1/overview")) {
            return {
                id: "P-Mock-Overview",
                name: "Ken Serizawa (Mock)",
                risk_score: 0.95,
                person: {
                    properties: {
                        DOB: "1980-05-15",
                        date_of_birth: "1980-05-15",
                        Telephone: "+81-90-1234-5678"
                    }
                },
                vehicles_list: ["Toyota Prius (Plate: 123-456)"],
                mobile_devices: ["iPhone 13 (IMEI: 9999...)"],
                digital_forensics: []
            };
        }

        return null;
    }
}

export const investigationApi = {
    getSummary: () => fetchApi("/dashboard/summary"),
    getPersons: (limit = 50, offset = 0) => fetchApi(`/entities/person?limit=${limit}&offset=${offset}`),
    getMissions: (limit = 50, offset = 0) => fetchApi(`/entities/mission?limit=${limit}&offset=${offset}`),
    getProjects: (limit = 50, offset = 0) => fetchApi(`/entities/project?limit=${limit}&offset=${offset}`),
    getHighRiskTargets: (limit = 10) => fetchApi(`/dashboard/high-risk-targets?limit=${limit}`),
    getNetworkOverview: () => fetchApi("/dashboard/network-overview"),
    getCentrality: () => fetchApi("/dashboard/centrality"),
    getCentralityInsights: () => fetchApi("/dashboard/centrality/insights"),
    getPersonOverview: (id: string) => fetchApi(`/investigation/phase1/overview/${id}`),
    getNetworkGraph: (id: string, depth = 1) => fetchApi(`/investigation/phase1/network-graph/${id}?depth=${depth}`),
    getEntityNetworkGraph: (id: string, label: string = "", depth = 1) => fetchApi(`/investigation/phase1/entity-network-graph/${id}?label=${label}&depth=${depth}`),
    getPersonVehicles: (id: string) => fetchApi(`/person/${id}/vehicles`),
    getParkingHistory: (id: string) => fetchApi(`/investigation/phase2/parking-history/${id}`),
    getShortestPath: (sourceId: string, targetId: string, depth = 4) =>
        fetchApi(`/person/${sourceId}/path-to/${targetId}?depth=${depth}`),
    getActivityLogs: (page = 1, limit = 100) =>
        fetchApi(`/activity-logs?page=${page}&limit=${limit}`),
    getPersonMSISDN: (id: string) => fetchApi(`/person/${id}/msisdn`),
    getPersonProjects: (id: string) => fetchApi(`/person/${id}/projects`),
    getCalls: (id: string) => fetchApi(`/person/${id}/calls`),
    getDynList: () => fetchApi(`/entities/dyn_list?limit=1000`),
    getPersonRelationships: (id: string) => fetchApi(`/person/${id}/relationships`),
    getPersonMissions: (id: string) => fetchApi(`/person/${id}/missions`),
    getPersonIMEI: (id: string) => fetchApi(`/person/${id}/imei`),
    getPersonIMSI: (id: string) => fetchApi(`/person/${id}/imsi`),
    getStalkingPatterns: () => fetchApi("/investigation/phase2/stalking-patterns"),
    getCoConspirators: () => fetchApi("/investigation/phase2/co-conspirators"),
    getConnectedCells: () => fetchApi("/investigation/phase2/connected-cells"),
    updatePersonProperty: (id: string, prop: string, val: boolean) => fetchApi(`/person/${id}/property?property=${prop}&value=${val}`, "PATCH"),
    getTelcos: () => fetchApi("/entities/telco"),
    getNodeConfigs: () => fetchApi("/settings/node-configs"),
    saveNodeConfigs: (configs: any[]) => fetchApi("/settings/node-configs", "POST", configs),
};
