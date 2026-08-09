/**
 * TVS Logistics API Service Layer
 * Supports production logging, response caching, validation error mapping, 
 * and handles progressive optimization job states.
 */

// In-memory cache for repetitive GET requests or static queries
const responseCache = new Map<string, { data: any; expiry: number }>();
const DEFAULT_CACHE_TTL = 30000; // 30 seconds TTL

function logClient(level: "INFO" | "WARN" | "ERROR", message: string, detail?: any) {
  const timestamp = new Date().toISOString();
  const detailStr = detail ? ` | Context: ${JSON.stringify(detail)}` : "";
  const logStr = `[${timestamp}] [CLIENT-${level}] ${message}${detailStr}`;
  
  if (level === "ERROR") {
    console.error(logStr);
  } else if (level === "WARN") {
    console.warn(logStr);
  } else {
    console.log(logStr);
  }
}

export interface AdventureStartParams {
  campaignId: string;
}

export interface AdventureActionParams {
  campaignId: string;
  history: any[];
  chosenOptionText: string;
  inventory: string[];
  currentQuest: string;
}

export interface ExcelValidationParams {
  fileBase64: string;
  fileName: string;
}

export interface OptimizeJobStartParams {
  vehicleId: string;
  binsCount: number;
}

export interface JobStateResponse {
  jobId: string;
  progress: number;
  status: string;
  currentStepIndex: number;
  steps: string[];
  results?: {
    optimizedTrolleysCount: number;
    efficiencyGainPercent: number;
    spaceUtilizationPercent: number;
    violationsSolvedCount: number;
  };
}

export const apiService = {
  /**
   * Helper to execute API requests with unified error handling and logging
   */
  async request(url: string, options: RequestInit = {}, useCache = false, ttl = DEFAULT_CACHE_TTL): Promise<any> {
    const cacheKey = `${url}_${options.body || ""}`;
    
    if (useCache && options.method === "GET") {
      const cached = responseCache.get(cacheKey);
      if (cached && Date.now() < cached.expiry) {
        logClient("INFO", `Cache HIT for ${url}`);
        return cached.data;
      }
    }

    logClient("INFO", `Initiating ${options.method || "GET"} request to ${url}`);
    
    try {
      const res = await fetch(url, {
        ...options,
        headers: {
          "Content-Type": "application/json",
          ...(options.headers || {}),
        },
      });

      if (!res.ok) {
        let errorData: any = {};
        try {
          errorData = await res.json();
        } catch (_) {
          // ignore
        }
        const errorMsg = errorData.error || `HTTP error! status: ${res.status}`;
        logClient("ERROR", `Request failed on ${url}`, { status: res.status, errorMsg });
        throw new Error(errorMsg);
      }

      const data = await res.json();
      
      if (useCache && options.method === "GET") {
        responseCache.set(cacheKey, { data, expiry: Date.now() + ttl });
      }

      return data;
    } catch (error: any) {
      logClient("ERROR", `Network/Execution failure on ${url}`, { error: error?.message || error });
      throw error;
    }
  },

  /**
   * Start adventure campaign
   */
  async startAdventure(params: AdventureStartParams): Promise<any> {
    return this.request("/api/adventure/start", {
      method: "POST",
      body: JSON.stringify(params),
    });
  },

  /**
   * Perform adventure choice action
   */
  async submitAdventureAction(params: AdventureActionParams): Promise<any> {
    return this.request("/api/adventure/action", {
      method: "POST",
      body: JSON.stringify(params),
    });
  },

  /**
   * Validate uploaded excel schema and structure on backend
   */
  async validateExcel(params: ExcelValidationParams): Promise<{ valid: boolean; rowsCount: number; error?: string }> {
    return this.request("/api/validate-excel", {
      method: "POST",
      body: JSON.stringify(params),
    });
  },

  /**
   * Spawns an asynchronous multi-step optimization job in the background
   */
  async startOptimizationJob(params: OptimizeJobStartParams): Promise<{ jobId: string; status: string; initialStatus: string }> {
    return this.request("/api/optimize-progress/start", {
      method: "POST",
      body: JSON.stringify(params),
    });
  },

  /**
   * Checks status of an ongoing optimization job
   */
  async getJobStatus(jobId: string): Promise<JobStateResponse> {
    return this.request(`/api/optimize-progress/status/${jobId}`, {
      method: "GET"
    }) as Promise<JobStateResponse>;
  }
};
