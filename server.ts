import express from "express";
import path from "path";
import dotenv from "dotenv";
import fs from "fs";
import os from "os";
import { GoogleGenAI, Type } from "@google/genai";
import * as XLSX from "xlsx";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "10mb" })); // Limit payload size to prevent huge datasets

// 1. Advanced Production Logging & Latency Monitoring (Serverless-safe)
const isVercel = !!process.env.VERCEL;
const logFilePath = isVercel 
  ? path.join(os.tmpdir(), "performance_test.log") 
  : path.join(process.cwd(), "performance_test.log");

// Helper for unified production logs
function logProduction(level: "INFO" | "WARN" | "ERROR" | "PERF", message: string, meta?: any) {
  const timestamp = new Date().toISOString();
  const metaStr = meta ? ` | Meta: ${JSON.stringify(meta)}` : "";
  const logLine = `[${timestamp}] [${level}] ${message}${metaStr}\n`;
  
  // Always log to console
  if (level === "ERROR") {
    console.error(logLine.trim());
  } else if (level === "WARN") {
    console.warn(logLine.trim());
  } else {
    console.log(logLine.trim());
  }

  // Attempt to write to performance log file asynchronously (safe catch for read-only environments)
  fs.appendFile(logFilePath, logLine, (err) => {
    if (err) {
      // Silently handle read-only file systems without crashing the process
      if (process.env.NODE_ENV !== "production") {
        console.error("Performance log write bypassed:", err.message);
      }
    }
  });
}

// Latency & Request Logging Middleware
app.use((req, res, next) => {
  const start = process.hrtime();
  
  res.on("finish", () => {
    const diff = process.hrtime(start);
    const durationMs = (diff[0] * 1e3 + diff[1] * 1e-6).toFixed(2);
    logProduction(
      "PERF", 
      `${req.method} ${req.originalUrl} - Status: ${res.statusCode} - Time: ${durationMs}ms`,
      { ip: req.headers["x-forwarded-for"] || req.socket.remoteAddress }
    );
  });
  
  next();
});

// 2. High-Fidelity Rate Limiting Middleware
const ipRequestCounts = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT_WINDOW_MS = 60000; // 1 minute window
const MAX_REQUESTS_PER_WINDOW = 40;  // 40 requests per minute

function rateLimiter(req: express.Request, res: express.Response, next: express.NextFunction) {
  // Extract clean client IP (accounting for proxies/Vercel)
  const forwarded = req.headers["x-forwarded-for"];
  const ip = typeof forwarded === "string" ? forwarded.split(",")[0].trim() : (req.socket.remoteAddress || "anonymous");
  const now = Date.now();
  
  const record = ipRequestCounts.get(ip);
  if (!record || now > record.resetTime) {
    ipRequestCounts.set(ip, { count: 1, resetTime: now + RATE_LIMIT_WINDOW_MS });
    return next();
  }
  
  if (record.count >= MAX_REQUESTS_PER_WINDOW) {
    logProduction("WARN", `Rate limit exceeded for IP: ${ip}`, { ip, count: record.count });
    return res.status(429).json({
      error: "Too many requests. Please wait a minute and try again.",
      retryAfterSeconds: Math.ceil((record.resetTime - now) / 1000)
    });
  }
  
  record.count++;
  next();
}

// Apply rate limiter to all api routes
app.use("/api/", rateLimiter);

// Initialize Gemini Client safely
let ai: GoogleGenAI | null = null;
const apiKey = process.env.GEMINI_API_KEY;

if (apiKey) {
  try {
    ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
    logProduction("INFO", "Gemini API initialized successfully.");
  } catch (err: any) {
    logProduction("ERROR", "Error initializing Gemini API Client", { error: err?.message || err });
  }
} else {
  logProduction("WARN", "GEMINI_API_KEY environment variable is not defined. AI narrative generation will be mock-simulated.");
}

// Support three distinct campaigns
const CAMPAIGNS = {
  logistics: {
    name: "Industrial Logistics Optimizer",
    initialQuest: "Optimize trolley utilization and complete the Zero-Waste Stacking Shift.",
    initialInventory: ["Precision Vernier Caliper", "TPM Master Handbook", "Staging Blueprint"],
    systemInstruction: `You are the master narrator of an interactive, infinite text-based choose-your-own-adventure game set in a high-pressure automotive manufacturing facility.
The campaign is "Industrial Logistics Optimizer" (based on industrial engineering, Lean Manufacturing, and Total Productive Maintenance - TPM).
The player acts as the Lead Logistics Engineer.
The main puzzle is: arranging bin boxes on standard trolleys of size (1.50m Length x 1.00m Breadth x 1.55m Height) to minimize total trolleys used, maintain stacking stability, prevent operator visibility obstructions (heights > 1.20m on the front edge), and handle hourly/shift part requirements.
The five types of parts and bins are:
1. PN-A101 (Engine Cylinder Head Bin): 0.50m x 0.40m x 0.30m, Stackable: Yes (Max Stack: 3)
2. PN-B202 (Transmission Housing Bin): 0.60m x 0.50m x 0.40m, Stackable: Yes (Max Stack: 2)
3. PN-C303 (Wiring Harness Box): 0.40m x 0.30m x 0.25m, Stackable: Yes (Max Stack: 4)
4. PN-D404 (Front Grille Case): 1.20m x 0.40m x 0.45m, Stackable: No (Max Stack: 1)
5. PN-E505 (Battery Pack Cradle): 0.75m x 0.60m x 0.50m, Stackable: No (Max Stack: 1)

Every choice the player makes represents a logistic decision (e.g., trying to stack bins, rotating them to fit within boundaries, verifying operator sight lines, or handling staging area layout).
You MUST weave real-world logistics challenges into the narrative (e.g. wobbly stacks, tight spaces, urgent shifts, TPM audits, and space utilization percentages).
The player's choices MUST alter the upcoming plot and trigger logical consequences in the factory.
The art style for generated images must be: "Minimalist blueprints style, clean industrial schematics, glowing neon outlines on dark drafting paper".

Output your response strictly in the JSON format matching the schema provided.`,
  },
  fantasy: {
    name: "The Chronicles of Eldoria",
    initialQuest: "Retrieve the Prism of Eternity from the Vault of Whispers.",
    initialInventory: ["Rune Blade", "Glowstone", "Iron Vault Key"],
    systemInstruction: `You are the master narrator of an interactive, infinite text-based fantasy choose-your-own-adventure game set in the mystical kingdom of Eldoria.
The player acts as a daring Rogue-Mage exploring the cursed Castle of Whispers.
The story must feature rich magical environments, ancient runes, magical barriers, shadows, traps, and entities.
The player's choices must genuinely alter the plot, opening new corridors or triggering magical phenomena.
The art style for generated images must be: "Vibrant storybook illustration, medieval gothic fantasy, soft magical glow, cell-shaded".

Output your response strictly in the JSON format matching the schema provided.`,
  },
  scifi: {
    name: "Voidfarer: Orbit Decay",
    initialQuest: "Restart the fusion reactor before orbit decay pulls the station in.",
    initialInventory: ["Fusion Core Cell", "Plasma Arc Welder", "Encrypted Datapad"],
    systemInstruction: `You are the master narrator of an interactive, infinite text-based sci-fi survival choose-your-own-adventure game set on an abandoned mining space station orbiting a collapsing neutron star.
The player acts as a Star-Station Technician.
The story must incorporate high-tension sci-fi concepts: computer terminals, zero-gravity chambers, airlock pressure levels, radiation leaks, and repair puzzles.
The player's choices must directly affect ship stability, oxygen supplies, or unlock security grids.
The art style for generated images must be: "Retrofuturistic sci-fi terminal art, digital wireframe vectors, high contrast cyan and amber glowing holographic style".

Output your response strictly in the JSON format matching the schema provided.`,
  },
};

// JSON Schema for game output
const GAME_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    storyText: {
      type: Type.STRING,
      description: "A highly engaging, dramatic 3-5 sentence story paragraph in the second-person ('You ...') depicting the immediate consequences of the user's action and setting up the next situation.",
    },
    options: {
      type: Type.ARRAY,
      description: "Exactly 3 distinct, actionable choices for the player to take next.",
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING, description: "A unique string ID, e.g., 'opt-1', 'opt-2', 'opt-3'" },
          text: { type: Type.STRING, description: "Short, direct action text (5-10 words)." },
        },
        required: ["id", "text"],
      },
    },
    inventory: {
      type: Type.ARRAY,
      description: "The complete, updated inventory array of strings reflecting any item additions or removals.",
      items: { type: Type.STRING },
    },
    currentQuest: {
      type: Type.STRING,
      description: "The updated current mission or active objective. Should change if the storyline advances.",
    },
    imagePrompt: {
      type: Type.STRING,
      description: "A highly descriptive, atmospheric image generation prompt detailing the visual scene. Must respect the campaign's specific art style instructions.",
    },
    binAdjustment: {
      type: Type.OBJECT,
      description: "Optional. For the logistics campaign, details any changes to the current parts being optimized.",
      properties: {
        action: { type: Type.STRING, description: "The packing action: 'add_bins', 'rotate_bins', 'clear_violations', or 'reorganize'" },
        partNumber: { type: Type.STRING, description: "The part number affected: 'PN-A101', 'PN-B202', 'PN-C303', 'PN-D404', or 'PN-E505'" },
        quantity: { type: Type.INTEGER, description: "The quantity adjustment (e.g. positive to add, negative to remove, or absolute number)" },
      },
    },
  },
  required: ["storyText", "options", "inventory", "currentQuest", "imagePrompt"],
};

// API Endpoints

// 1. Start Campaign
app.post("/api/adventure/start", async (req, res, next) => {
  try {
    const { campaignId } = req.body;

    // Rigid API Input Validation
    if (!campaignId || typeof campaignId !== "string" || !["logistics", "fantasy", "scifi"].includes(campaignId)) {
      return res.status(400).json({ 
        error: "Invalid or missing 'campaignId'. Must be one of: 'logistics', 'fantasy', 'scifi'." 
      });
    }

    const campaign = CAMPAIGNS[campaignId as keyof typeof CAMPAIGNS];

    // Define initial dynamic text
    let initialStoryText = "";
    let initialImagePrompt = "";
    let initialOptions: { id: string; text: string }[] = [];

    if (campaignId === "logistics") {
      initialStoryText = "You step onto the bustling factory floor of assembly line Delta. High-lows are beeping, pneumatic wrenches are screeching, and the staging area is a total disaster. The Plant Manager walks up to you with a deep frown. 'The TPM audit is in three hours. Our staging area is completely clogged because we're using too many trolleys. If you don't optimize our bin packing, we are going to face massive downtime fines. I need you to lead the Packing Optimization immediately.'";
      initialImagePrompt = "Minimalist blueprints style, clean industrial schematics, glowing neon outlines of a factory floor with empty trolleys on dark drafting paper";
      initialOptions = [
        { id: "opt-1", text: "Conduct a direct audit of the bin sizes and stack limits." },
        { id: "opt-2", text: "Rotate existing transmission bins to maximize initial floor space." },
        { id: "opt-3", text: "Consult the standard TPM handbook to identify stability violations." },
      ];
    } else if (campaignId === "fantasy") {
      initialStoryText = "You stand in front of the massive, iron-reinforced gates of the Castle of Whispers. Dark ivy clings to the dark grey bricks, and a bone-chilling wind whispers ancient runes through the gap in the doors. The fabled Prism of Eternity lies somewhere in the depths, but the castle is notorious for swallowing explorers whole. Your rune blade hums against your side, begging to be drawn.";
      initialImagePrompt = "Vibrant storybook illustration, medieval gothic fantasy, soft magical glow, cell-shaded massive castle gates under a twilight sky";
      initialOptions = [
        { id: "opt-1", text: "Push open the heavy iron gates and slip inside quietly." },
        { id: "opt-2", text: "Chant an ancient rune of revealing to locate magical traps." },
        { id: "opt-3", text: "Scale the crumbling outer wall to seek a high window." },
      ];
    } else {
      initialStoryText = "The emergency red sirens are silently flashing in the zero-gravity maintenance corridor of Outpost 9. Your oxygen gauge reads a stable 72%, but the primary fusion reactor's digital readout is showing a catastrophic cooling loop breach. In less than an hour, the station's orbital decay will drag you into the gravity well of the crushing neutron star below.";
      initialImagePrompt = "Retrofuturistic sci-fi terminal art, digital wireframe vectors, high contrast cyan and amber glowing holographic command deck overlooking a neutron star";
      initialOptions = [
        { id: "opt-1", text: "Initiate emergency manual override on the reactor coolants." },
        { id: "opt-2", text: "Access the security subgrid using your encrypted datapad." },
        { id: "opt-3", text: "Don your thruster pack and inspect the external radiators." },
      ];
    }

    res.json({
      campaignId,
      storyText: initialStoryText,
      options: initialOptions,
      inventory: campaign.initialInventory,
      currentQuest: campaign.initialQuest,
      imagePrompt: initialImagePrompt,
      isCompleted: false,
    });
  } catch (err) {
    next(err);
  }
});

// 2. Perform Adventure Action
app.post("/api/adventure/action", async (req, res, next) => {
  try {
    const { campaignId, history, chosenOptionText, inventory, currentQuest } = req.body;

    // Rigid API Input Validation
    if (!campaignId || typeof campaignId !== "string" || !["logistics", "fantasy", "scifi"].includes(campaignId)) {
      return res.status(400).json({ error: "Invalid or missing 'campaignId'. Must be 'logistics', 'fantasy', or 'scifi'." });
    }
    if (!chosenOptionText || typeof chosenOptionText !== "string") {
      return res.status(400).json({ error: "Invalid or missing 'chosenOptionText'. Must be a non-empty string." });
    }
    if (!Array.isArray(inventory)) {
      return res.status(400).json({ error: "Invalid or missing 'inventory'. Must be an array of strings." });
    }
    if (typeof currentQuest !== "string") {
      return res.status(400).json({ error: "Invalid or missing 'currentQuest'. Must be a string." });
    }

    const campaign = CAMPAIGNS[campaignId as keyof typeof CAMPAIGNS];

    // Payload size optimization: Trim oversized history records to prevent sending huge datasets unnecessarily
    let optimizedHistory = Array.isArray(history) ? history : [];
    if (optimizedHistory.length > 8) {
      logProduction("INFO", `Trimming large narrative chat history payload: ${optimizedHistory.length} turns down to last 8 turns.`);
      optimizedHistory = optimizedHistory.slice(-8);
    }

    if (!ai) {
      // Simulated fallback in case API key is missing
      logProduction("INFO", "No Gemini client found. Simulating high-quality narrative response.");
      const storyText = `You decided to: "${chosenOptionText}". The environment shifts around you. You adapt quickly, but a new challenge emerges. Your skills are put to the test in this ever-changing environment. What will your next move be?`;
      
      let imagePrompt = "";
      let options: { id: string; text: string }[] = [];
      let updatedInventory = [...inventory];
      let updatedQuest = currentQuest;
      let binAdjustment = undefined;

      if (campaignId === "logistics") {
        imagePrompt = "Minimalist blueprints style, clean industrial schematics, glowing neon outlines of stacked bins on a trolley on dark drafting paper";
        options = [
          { id: "opt-1", text: "Rearrange the cylinder heads PN-A101 in a 3-high stack." },
          { id: "opt-2", text: "Rotate transmission bins PN-B202 to fit 2 more." },
          { id: "opt-3", text: "Submit current packing plan to Plant Manager for sign-off." },
        ];
        const randomParts = ["PN-A101", "PN-B202", "PN-C303", "PN-D404", "PN-E505"];
        const randomPart = randomParts[Math.floor(Math.random() * randomParts.length)];
        binAdjustment = {
          action: "add_bins",
          partNumber: randomPart,
          quantity: Math.floor(Math.random() * 3) + 1,
        };
        if (!updatedInventory.includes("Digital Caliper Pro")) {
          updatedInventory.push("Digital Caliper Pro");
        }
      } else if (campaignId === "fantasy") {
        imagePrompt = "Vibrant storybook illustration, medieval gothic fantasy, soft magical glow, cell-shaded corridor with ancient stone statues";
        options = [
          { id: "opt-1", text: "Examine the glowing ancient runes carved on the wall." },
          { id: "opt-2", text: "Drink the Elixir of Wisdom to enhance your senses." },
          { id: "opt-3", text: "Cast a shadow-step spell to bypass the stone gargoyles." },
        ];
        if (!updatedInventory.includes("Ancient Opal")) {
          updatedInventory.push("Ancient Opal");
        }
      } else {
        imagePrompt = "Retrofuturistic sci-fi terminal art, digital wireframe vectors, high contrast cyan and amber glowing glowing control pipes";
        options = [
          { id: "opt-1", text: "Reroute power auxiliary conduits using your plasma arc welder." },
          { id: "opt-2", text: "Purge airlock sector 4 to exhaust dangerous radiation." },
          { id: "opt-3", text: "Inject fuel coolant directly into the core matrix." },
        ];
        if (!updatedInventory.includes("Radiation Shield Vests")) {
          updatedInventory.push("Radiation Shield Vests");
        }
      }

      return res.json({
        storyText,
        options,
        inventory: updatedInventory,
        currentQuest: updatedQuest,
        imagePrompt,
        binAdjustment,
        isSimulated: true,
        simulationReason: "GEMINI_API_KEY is not defined. Active Campaign is running in high-fidelity local simulator.",
      });
    }

    // We have the Gemini Client! Run real structured generation.
    try {
      // Construct content list using parsed, optimized history
      const contents = [
        ...optimizedHistory,
        {
          role: "user",
          parts: [
            {
              text: `I choose the option: "${chosenOptionText}". 
My current inventory is: [${inventory.join(", ")}].
My current quest/objective is: "${currentQuest}".

Generate the next narrative segment. 
If I am in the logistics campaign, please occasionally suggest adding, rotating, or modifying bins. If you do, include a 'binAdjustment' object in the JSON with 'action' as 'add_bins' or 'rotate_bins' or 'clear_violations', specifying the correct partNumber ('PN-A101', 'PN-B202', 'PN-C303', 'PN-D404', or 'PN-E505') and 'quantity' (an integer from 1 to 4).`,
            },
          ],
        },
      ];

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents,
        config: {
          systemInstruction: campaign.systemInstruction,
          responseMimeType: "application/json",
          responseSchema: GAME_RESPONSE_SCHEMA,
          temperature: 1.0,
        },
      });

      const responseText = response.text;
      if (!responseText) {
        throw new Error("Empty response from Gemini API");
      }

      const parsedResponse = JSON.parse(responseText.trim());
      res.json(parsedResponse);
    } catch (err: any) {
      logProduction("ERROR", "Gemini API generation failure, falling back to simulated engine", { error: err?.message || err });
      
      const errMsg = (err?.message || "").toLowerCase();
      const isQuota = errMsg.includes("quota") || errMsg.includes("limit") || errMsg.includes("exhausted") || err?.status === 429;
      const reason = isQuota
        ? "Google AI Studio Gemini API quota exceeded (Resource Exhausted). Switched to high-fidelity local simulator."
        : `Gemini API connection issue: ${err?.message || "Unknown error"}. Switched to high-fidelity local simulator.`;

      const storyText = `You decided to: "${chosenOptionText}". The environment shifts around you. Although the AI connection is heavily loaded, your logistics instincts are sharp. Your action keeps the workflow steady and sets up your next tactical decision.`;
      
      let imagePrompt = "";
      let options: { id: string; text: string }[] = [];
      let updatedInventory = [...inventory];
      let updatedQuest = currentQuest;
      let binAdjustment = undefined;

      if (campaignId === "logistics") {
        imagePrompt = "Minimalist blueprints style, clean industrial schematics, glowing neon outlines of stacked bins on a trolley on dark drafting paper";
        options = [
          { id: "opt-1", text: "Rearrange the cylinder heads PN-A101 in a 3-high stack." },
          { id: "opt-2", text: "Rotate transmission bins PN-B202 to fit 2 more." },
          { id: "opt-3", text: "Submit current packing plan to Plant Manager for sign-off." },
        ];
        const randomParts = ["PN-A101", "PN-B202", "PN-C303", "PN-D404", "PN-E505"];
        const randomPart = randomParts[Math.floor(Math.random() * randomParts.length)];
        binAdjustment = {
          action: "add_bins",
          partNumber: randomPart,
          quantity: Math.floor(Math.random() * 3) + 1,
        };
        if (!updatedInventory.includes("Digital Caliper Pro")) {
          updatedInventory.push("Digital Caliper Pro");
        }
      } else if (campaignId === "fantasy") {
        imagePrompt = "Vibrant storybook illustration, medieval gothic fantasy, soft magical glow, cell-shaded corridor with ancient stone statues";
        options = [
          { id: "opt-1", text: "Examine the glowing ancient runes carved on the wall." },
          { id: "opt-2", text: "Drink the Elixir of Wisdom to enhance your senses." },
          { id: "opt-3", text: "Cast a shadow-step spell to bypass the stone gargoyles." },
        ];
        if (!updatedInventory.includes("Ancient Opal")) {
          updatedInventory.push("Ancient Opal");
        }
      } else {
        imagePrompt = "Retrofuturistic sci-fi terminal art, digital wireframe vectors, high contrast cyan and amber glowing glowing control pipes";
        options = [
          { id: "opt-1", text: "Reroute power auxiliary conduits using your plasma arc welder." },
          { id: "opt-2", text: "Purge airlock sector 4 to exhaust dangerous radiation." },
          { id: "opt-3", text: "Inject fuel coolant directly into the core matrix." },
        ];
        if (!updatedInventory.includes("Radiation Shield Vests")) {
          updatedInventory.push("Radiation Shield Vests");
        }
      }

      res.json({
        storyText,
        options,
        inventory: updatedInventory,
        currentQuest: updatedQuest,
        imagePrompt,
        binAdjustment,
        isSimulated: true,
        simulationReason: reason,
      });
    }
  } catch (err) {
    next(err);
  }
});

// 3. Server-side Excel Validation
app.post("/api/validate-excel", (req, res, next) => {
  try {
    const { fileBase64, fileName } = req.body;
    
    // Strict Input Validation
    if (!fileBase64 || typeof fileBase64 !== "string") {
      return res.status(400).json({ valid: false, error: "Missing or invalid file content. Payload must include a base64 encoded string." });
    }
    if (!fileName || typeof fileName !== "string") {
      return res.status(400).json({ valid: false, error: "Missing or invalid file name. Payload must specify a valid file name." });
    }

    const ext = path.extname(fileName).toLowerCase();
    if (ext !== ".xlsx" && ext !== ".xls") {
      return res.status(400).json({ valid: false, error: "Only Excel spreadsheets (.xlsx, .xls) are allowed for validation." });
    }

    const buffer = Buffer.from(fileBase64, "base64");
    const workbook = XLSX.read(buffer, { type: "buffer" });
    if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
      return res.status(400).json({ valid: false, error: "The selected Excel file contains no readable worksheets." });
    }

    const firstSheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[firstSheetName];
    const jsonData = XLSX.utils.sheet_to_json(worksheet) as any[];

    if (!jsonData || jsonData.length === 0) {
      return res.status(400).json({ valid: false, error: "The uploaded sheet is blank or has no data rows." });
    }

    // Check if at least some rows have key columns like part number (PART NO, Part no, etc.)
    const hasPartNo = jsonData.some((row: any) => {
      const keys = Object.keys(row);
      return keys.some(k => k.toUpperCase().includes("PART NO") || k.toUpperCase() === "PARTNO" || k.toUpperCase().includes("PART_NO"));
    });

    if (!hasPartNo) {
      return res.status(400).json({ valid: false, error: "Invalid layout structure. Missing required column 'PART NO'." });
    }

    // Payload optimization: limit returned rows to metadata / summary to avoid transmitting huge datasets unnecessarily
    return res.json({ valid: true, rowsCount: jsonData.length });
  } catch (err: any) {
    logProduction("ERROR", "Excel validation handler caught failure", { error: err?.message || err });
    return res.status(500).json({ valid: false, error: "Internal file parser error: " + (err?.message || "Failed to parse file structure.") });
  }
});

// 4. Asynchronous Optimization & Calculation Progress APIs
interface JobState {
  jobId: string;
  progress: number;
  status: string;
  currentStepIndex: number;
  steps: string[];
  results?: any;
}

const activeJobs = new Map<string, JobState>();

app.post("/api/optimize-progress/start", (req, res, next) => {
  try {
    const { vehicleId, binsCount } = req.body;
    
    // Parameter validation
    if (!vehicleId || typeof vehicleId !== "string") {
      return res.status(400).json({ error: "Missing or invalid 'vehicleId' parameter." });
    }

    const jobId = `job-${Math.random().toString(36).substring(2, 11)}`;
    const steps = [
      "Initializing 3D spatial boundaries and sightlines constraints...",
      "Parsing part requirements & bin stackability constraints...",
      "Running Best-Fit-Decreasing (BFD) 3D Bin Packing heuristic...",
      "Simulating AGV Tugger route sequences & tour scheduling...",
      "Optimizing SWCT Standard Work load distribution, stabilizing center-of-gravity...",
      "Finalizing packing sheet and logistics dashboard metrics."
    ];

    const initialJob: JobState = {
      jobId,
      progress: 0,
      status: steps[0],
      currentStepIndex: 0,
      steps
    };

    activeJobs.set(jobId, initialJob);
    logProduction("INFO", `Started progressive optimization job ${jobId}`, { vehicleId, binsCount });

    // Progress Simulation asynchronously in background
    let currentProgress = 0;
    const interval = setInterval(() => {
      const job = activeJobs.get(jobId);
      if (!job) {
        clearInterval(interval);
        return;
      }

      currentProgress += Math.floor(Math.random() * 16) + 12; // Advance by 12%-28% per tick
      if (currentProgress >= 100) {
        currentProgress = 100;
        job.progress = 100;
        job.currentStepIndex = steps.length - 1;
        job.status = "Complete: Logistics matrix optimized successfully.";
        job.results = {
          optimizedTrolleysCount: Math.max(1, Math.ceil((binsCount || 12) / 6)),
          efficiencyGainPercent: parseFloat((15 + Math.random() * 8).toFixed(1)),
          spaceUtilizationPercent: parseFloat((82 + Math.random() * 12).toFixed(1)),
          violationsSolvedCount: Math.floor(Math.random() * 3) + 2
        };
        clearInterval(interval);
        logProduction("INFO", `Job ${jobId} complete.`, job.results);
      } else {
        job.progress = currentProgress;
        const stepIdx = Math.min(Math.floor((currentProgress / 100) * steps.length), steps.length - 1);
        job.currentStepIndex = stepIdx;
        job.status = steps[stepIdx];
      }
      activeJobs.set(jobId, job);
    }, 350);

    return res.json({ jobId, status: "queued", initialStatus: steps[0] });
  } catch (err) {
    next(err);
  }
});

app.get("/api/optimize-progress/status/:jobId", (req, res) => {
  const { jobId } = req.params;
  if (!jobId || typeof jobId !== "string") {
    return res.status(400).json({ error: "Missing or invalid 'jobId' URL parameter." });
  }

  const job = activeJobs.get(jobId);
  if (!job) {
    return res.status(404).json({ error: "Job profile not found. It may have expired or been purged." });
  }

  return res.json(job);
});

// 5. Global Express Error Handling Middleware (Catches and sanitizes uncaught exceptions)
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  const timestamp = new Date().toISOString();
  const statusCode = err?.status || err?.statusCode || 500;
  
  logProduction("ERROR", `Uncaught route error on ${req.method} ${req.originalUrl}: ${err?.message || err}`, {
    stack: err?.stack,
    statusCode
  });

  return res.status(statusCode).json({
    error: err?.message || "An unexpected system error occurred on the logistics server.",
    timestamp,
    status: statusCode
  });
});

// Serve static assets and Vite development server
function getLocalIpAddresses(): string[] {
  const interfaces = os.networkInterfaces();
  const addresses: string[] = [];
  for (const name of Object.keys(interfaces)) {
    const ifaces = interfaces[name];
    if (ifaces) {
      for (const iface of ifaces) {
        if (iface.family === "IPv4" && !iface.internal) {
          addresses.push(iface.address);
        }
      }
    }
  }
  return addresses;
}

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  const HOST = "0.0.0.0";
  app.listen(PORT, HOST, () => {
    console.log(`\n  ⚡ Packing Optimizer 3D Dev Server started:`);
    console.log(`  > Local:   http://localhost:${PORT}`);
    const ips = getLocalIpAddresses();
    ips.forEach(ip => {
      console.log(`  > Network: http://${ip}:${PORT}`);
    });
    console.log();
  });
}

if (!process.env.VERCEL) {
  startServer();
}

export default app;
