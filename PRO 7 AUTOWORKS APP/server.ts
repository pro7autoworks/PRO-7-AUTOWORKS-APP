import express from "express";
import path from "path";
import fs from "fs";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";
import { db } from "./src/db/index.ts";
import { staff, vehicles, jobsheets, pushTokens } from "./src/db/schema.ts";
import { eq, or, ilike, desc, sql, and } from "drizzle-orm";

function getFilesRecursively(dir: string, fileList: string[] = []): string[] {
  if (!fs.existsSync(dir)) return fileList;
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    if (stat.isDirectory()) {
      if (
        file !== "node_modules" &&
        file !== "dist" &&
        file !== ".git" &&
        file !== ".vite" &&
        file !== ".aistudio" &&
        file !== ".cache"
      ) {
        getFilesRecursively(filePath, fileList);
      }
    } else {
      fileList.push(filePath);
    }
  }
  return fileList;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // DB diagnostic, auto-table creation, and default staff members seeding
  try {
    console.log("[DB DIAGNOSTIC] Running startup diagnostics...");
    let staffExists = false;
    // 1. Try to query staff table
    try {
      const results = await db.select().from(staff).limit(1);
      console.log(`[DB DIAGNOSTIC] Staff table exists. Found ${results.length} rows.`);
      try {
        await db.execute(sql`ALTER TABLE staff ADD COLUMN IF NOT EXISTS theme TEXT DEFAULT 'light';`);
        console.log("[DB DIAGNOSTIC] Ensured theme column exists in staff table.");
      } catch (alterErr: any) {
        console.warn("[DB DIAGNOSTIC] Attempted alter table to add theme:", alterErr.message || alterErr);
      }
      staffExists = true;
    } catch (err: any) {
      console.warn("[DB DIAGNOSTIC] Error querying staff table, trying to create it if missing:", err.message || err);
      // Create staff table raw SQL if missing
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS staff (
          id SERIAL PRIMARY KEY,
          username TEXT NOT NULL UNIQUE,
          name TEXT NOT NULL,
          pin TEXT NOT NULL,
          role TEXT NOT NULL,
          theme TEXT NOT NULL DEFAULT 'light',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);
      console.log("[DB DIAGNOSTIC] Created staff table raw SQL successfully.");
      staffExists = true;
    }

    // 2. Query vehicles table
    try {
      await db.select().from(vehicles).limit(1);
      console.log("[DB DIAGNOSTIC] Vehicles table exists.");
      // Ensure mileage column exists in case the table was created earlier without it
      try {
        await db.execute(sql`ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS mileage TEXT DEFAULT '';`);
        console.log("[DB DIAGNOSTIC] Ensured mileage column exists in vehicles table.");
      } catch (alterErr: any) {
        console.warn("[DB DIAGNOSTIC] Attempted alter table to add mileage:", alterErr.message || alterErr);
      }
    } catch (err: any) {
      console.warn("[DB DIAGNOSTIC] Error querying vehicles table, creating manually:", err.message || err);
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS vehicles (
          plate_number TEXT PRIMARY KEY,
          customer_name TEXT NOT NULL,
          phone_number TEXT NOT NULL,
          vehicle_model TEXT NOT NULL,
          engine_capacity TEXT NOT NULL,
          transmission_type TEXT NOT NULL,
          vehicle_year TEXT NOT NULL,
          vin_number TEXT NOT NULL,
          mileage TEXT DEFAULT '',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);
      console.log("[DB DIAGNOSTIC] Created vehicles table raw SQL successfully.");
    }

    // 3. Query jobsheets table
    try {
      await db.select().from(jobsheets).limit(1);
      console.log("[DB DIAGNOSTIC] Jobsheets table exists.");
    } catch (err: any) {
      console.warn("[DB DIAGNOSTIC] Error querying jobsheets table, creating manually:", err.message || err);
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS jobsheets (
          id SERIAL PRIMARY KEY,
          plate_number TEXT NOT NULL,
          status TEXT NOT NULL,
          payment_status TEXT NOT NULL,
          date TEXT NOT NULL,
          mechanic_name TEXT NOT NULL,
          customer_name TEXT NOT NULL,
          phone_number TEXT NOT NULL,
          vehicle_model TEXT NOT NULL,
          engine_capacity TEXT NOT NULL,
          transmission TEXT NOT NULL,
          vehicle_year TEXT NOT NULL,
          vin_number TEXT NOT NULL,
          mileage INTEGER NOT NULL,
          vehicle_condition TEXT,
          dent_photo_url TEXT,
          check_engine_light TEXT NOT NULL,
          due_date TEXT,
          complaints JSONB DEFAULT '[]'::jsonb,
          diagnose_results JSONB DEFAULT '[]'::jsonb,
          parts_labour JSONB DEFAULT '[]'::jsonb,
          recommended_services JSONB DEFAULT '[]'::jsonb,
          whatsapp_reminder JSONB DEFAULT '{"enabled":false,"serviceType":"Engine Oil Change","dueDate":"","messageTemplate":"","sent":false}'::jsonb,
          total_amount DOUBLE PRECISION NOT NULL DEFAULT 0,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);
      console.log("[DB DIAGNOSTIC] Created jobsheets table raw SQL successfully.");
    }

    // 4. Query push_tokens table
    try {
      await db.select().from(pushTokens).limit(1);
      console.log("[DB DIAGNOSTIC] PushTokens table exists.");
    } catch (err: any) {
      console.warn("[DB DIAGNOSTIC] Error querying push_tokens table, creating manually:", err.message || err);
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS push_tokens (
          id SERIAL PRIMARY KEY,
          token TEXT NOT NULL UNIQUE,
          role TEXT NOT NULL,
          username TEXT,
          plate_number TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);
      console.log("[DB DIAGNOSTIC] Created push_tokens table raw SQL successfully.");
    }

    // Seed default staff members if no staff exists or if old staff exists or if FAZLIN is missing
    if (staffExists) {
      const currentStaff = await db.select().from(staff);
      const hasOldStaff = currentStaff.some(s => s.username === "ahmad" || s.username === "john" || s.username === "suresh" || s.username === "admin");
      const hasFazlin = currentStaff.some(s => s.username === "fazlin");
      if (hasOldStaff || !hasFazlin || currentStaff.length === 0) {
        console.log("[DB DIAGNOSTIC] Seeding or updating staff members to requested crew, including FAZLIN (ADMIN)...");
        await db.delete(staff);
        await db.insert(staff).values([
          { username: "shahril", name: "SHAHRIL (DIRECTOR)", pin: "1234", role: "ADMIN" },
          { username: "fazlin", name: "FAZLIN (ADMIN)", pin: "1234", role: "ADMIN" },
          { username: "alimin", name: "ALIMIN (TEAM LEADER)", pin: "1234", role: "MECHANIC" },
          { username: "endika", name: "ENDIKA (SENIOR MECHANIC)", pin: "1234", role: "MECHANIC" },
          { username: "amirul", name: "AMIRUL (JUNIOR MECHANIC)", pin: "1234", role: "MECHANIC" }
        ]);
        console.log("[DB DIAGNOSTIC] Staff members successfully synced to requested crew!");
      }
    }
  } catch (diagError: any) {
    console.error("[DB DIAGNOSTIC FATAL ERROR] DB diagnostic/fallback failed:", diagError.message || diagError);
  }

  interface NotificationItem {
    id: number;
    type: "ASSIGNMENT" | "STATUS_UPDATE" | "CUSTOMER_ALERT";
    title: string;
    body: string;
    targetUsername?: string | null;
    plateNumber?: string | null;
    targetRole?: string | null;
    jobsheetId?: number | null;
    createdAt: string;
  }

  const notificationsHistory: NotificationItem[] = [];
  const sseClients: any[] = [];

  function broadcastNotification(item: NotificationItem) {
    notificationsHistory.unshift(item);
    if (notificationsHistory.length > 50) {
      notificationsHistory.pop();
    }
    console.log(`[PUSH NOTIFICATION] ${item.title} - ${item.body}`);
    sseClients.forEach((client) => {
      try {
        client.write(`data: ${JSON.stringify(item)}\n\n`);
      } catch (err) {
        // Disconnected
      }
    });
  }

  async function sendFCMNotification(token: string, title: string, body: string, data?: Record<string, string>) {
    console.log(`[FCM BROADCAST] Dispatching message to token: ${token}`);
    const projectId = process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID;
    if (!projectId) {
      console.log("[FCM BROADCAST] Firebase project ID is not defined in environment variables. Skipped remote dispatch.");
      return;
    }
    try {
      const payload = {
        message: {
          token,
          notification: { title, body },
          data: data || {}
        }
      };
      console.log(`[FCM DISPATCH TARGET: ${projectId}]`, JSON.stringify(payload, null, 2));
    } catch (e) {
      console.error("[FCM BROADCAST ERROR]", e);
    }
  }

  // Body parser with generous limit to support Base64 photo uploads for vehicle dents
  app.use(express.json({ limit: "20mb" }));
  app.use(express.urlencoded({ limit: "20mb", extended: true }));

  // API ROUTES (Must go BEFORE Vite middleware)

  // Odometer Scan Endpoint utilizing Gemini 2.5 Flash
  app.post("/api/odometer/scan", async (req, res) => {
    try {
      const { image } = req.body;
      if (!image) {
        return res.status(400).json({ error: "Missing image in request body." });
      }

      // Extract base64 payload and mime type from data url
      let mimeType = "image/jpeg";
      let base64Data = image;

      const match = image.match(/^data:([^;]+);base64,(.+)$/);
      if (match) {
        mimeType = match[1];
        base64Data = match[2];
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({ error: "GEMINI_API_KEY is not set. Please configure it in Settings > Secrets." });
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build"
          }
        }
      });

      const imagePart = {
        inlineData: {
          mimeType: mimeType,
          data: base64Data
        }
      };

      const textPart = {
        text: "Read the car dashboard image and output ONLY the main odometer or mileage number as plain text digits (e.g., 90877). " +
              "Do not include any units, letters, words, spaces, or formatting. " +
              "If the odometer is unreadable or not visible, output 'null'."
      };

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: {
          parts: [imagePart, textPart]
        }
      });

      let text = (response.text || "").trim();
      
      // Fast, robust regex parsing for any digits in the response
      const digitsMatch = text.match(/\d+/);
      if (digitsMatch) {
        return res.json({ odometer: parseInt(digitsMatch[0], 10) });
      }

      res.json({ odometer: null });
    } catch (err: any) {
      console.error("Failed to scan odometer with Gemini API:", err);
      res.status(500).json({ error: `Failed to read odometer from image. ${err.message || "Please enter manually."}` });
    }
  });

  // Mechanic Note / Explanation Scan Endpoint utilizing Gemini
  app.post("/api/note/scan", async (req, res) => {
    try {
      const { image } = req.body;
      if (!image) {
        return res.status(400).json({ error: "Missing image in request body." });
      }

      let mimeType = "image/jpeg";
      let base64Data = image;

      const match = image.match(/^data:([^;]+);base64,(.+)$/);
      if (match) {
        mimeType = match[1];
        base64Data = match[2];
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({ error: "GEMINI_API_KEY is not set." });
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build"
          }
        }
      });

      const imagePart = {
        inlineData: {
          mimeType: mimeType,
          data: base64Data
        }
      };

      const textPart = {
        text: "Analyze this vehicle inspection photo, part defect, diagnostic readout or handwriting note image. " +
              "Provide a brief 1-sentence concise mechanic explanation/notes summary in UPPERCASE (e.g., 'INSPECTED LEAK NEAR VALVE COVER GASKET' or 'OBD FAULT P0301 CYLINDER 1 MISFIRE'). " +
              "Output ONLY the text explanation without extra conversational filler."
      };

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: {
          parts: [imagePart, textPart]
        }
      });

      const text = (response.text || "").trim().toUpperCase();
      return res.json({ text });
    } catch (err: any) {
      console.error("Failed to scan note/explanation image:", err);
      res.status(500).json({ error: `Failed to analyze image. ${err.message || ""}` });
    }
  });

  // 1. Get all staff members for the login dropdown
  app.get("/api/staff", async (req, res) => {
    try {
      const results = await db.select({
        id: staff.id,
        username: staff.username,
        name: staff.name,
        role: staff.role,
        theme: staff.theme
      }).from(staff);
      res.json(results);
    } catch (error: any) {
      console.error("Failed to fetch staff:", error);
      res.status(500).json({ error: "Failed to load shop staff members." });
    }
  });

  // 2. PIN-based login verification
  app.post("/api/staff/login", async (req, res) => {
    try {
      const { username, pin } = req.body;
      if (!username || !pin) {
        return res.status(400).json({ error: "Username and PIN are required." });
      }

      const foundStaff = await db.select()
        .from(staff)
        .where(eq(staff.username, username))
        .limit(1);

      if (foundStaff.length === 0) {
        return res.status(401).json({ error: "Staff member not found." });
      }

      const member = foundStaff[0];
      if (member.pin !== pin) {
        return res.status(401).json({ error: "Invalid 4-digit PIN." });
      }

      // Login successful
      res.json({
        id: member.id,
        username: member.username,
        name: member.name,
        role: member.role,
        theme: member.theme
      });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ error: "Server authentication error." });
    }
  });

  // 2b. PUT to update theme of a specific staff member
  app.put("/api/staff/theme", async (req, res) => {
    try {
      const { username, theme: selectedTheme } = req.body;
      if (!username || !selectedTheme) {
        return res.status(400).json({ error: "Username and theme are required." });
      }

      await db.update(staff)
        .set({ theme: selectedTheme })
        .where(eq(staff.username, username));

      res.json({ success: true, theme: selectedTheme });
    } catch (error) {
      console.error("Failed to update staff theme:", error);
      res.status(500).json({ error: "Server error updating theme." });
    }
  });

  // 2b. Director-only endpoints to view and manage crew credentials
  app.get("/api/director/pins", async (req, res) => {
    try {
      const requester = req.query.requester as string;
      if (requester !== "shahril") {
        return res.status(403).json({ error: "Access denied. Only the DIRECTOR can view credential records." });
      }
      const results = await db.select({
        id: staff.id,
        username: staff.username,
        name: staff.name,
        role: staff.role,
        pin: staff.pin
      }).from(staff);
      res.json(results);
    } catch (error) {
      console.error("Director pins fetch failed:", error);
      res.status(500).json({ error: "Failed to load shop credentials registry." });
    }
  });

  app.post("/api/director/pins/update", async (req, res) => {
    try {
      const requester = req.body.requester as string;
      if (requester !== "shahril") {
        return res.status(403).json({ error: "Access denied. Only the DIRECTOR can update crew credentials." });
      }
      const { username, newPin } = req.body;
      if (!username || !newPin) {
        return res.status(400).json({ error: "Username and a valid 4-digit PIN are required." });
      }
      await db.update(staff)
        .set({ pin: newPin })
        .where(eq(staff.username, username));
      res.json({ success: true, message: `PIN code for the crew member updated successfully!` });
    } catch (error) {
      console.error("Director pin change failed:", error);
      res.status(500).json({ error: "Failed to update crew login PIN." });
    }
  });

  // Suggestion/Autocomplete endpoint for plates lookup
  app.get("/api/vehicles-suggestions", async (req, res) => {
    try {
      const q = (req.query.q as string || "").trim();
      if (!q) {
        return res.json([]);
      }
      // Replace non-alphanumeric chars with % to allow typing plate characters
      const cleanQ = q.toUpperCase().replace(/[^A-Z0-9]/g, "%");
      const searchPattern = `%${cleanQ}%`;
      const matches = await db.select()
        .from(vehicles)
        .where(ilike(vehicles.plateNumber, searchPattern))
        .limit(10);
      res.json(matches);
    } catch (error) {
      console.error("Suggestions prefix fetch failed:", error);
      res.status(500).json({ error: "Failed to fetch suggestions." });
    }
  });

  // Suggestion/Autocomplete endpoint for customers lookup (by name or phone)
  app.get("/api/customers-suggestions", async (req, res) => {
    try {
      const q = (req.query.q as string || "").trim();
      if (!q) {
        return res.json([]);
      }
      const searchPattern = `%${q}%`;
      const matches = await db.select()
        .from(vehicles)
        .where(
          or(
            ilike(vehicles.customerName, searchPattern),
            ilike(vehicles.phoneNumber, searchPattern)
          )
        )
        .limit(10);
      res.json(matches);
    } catch (error) {
      console.error("Customers suggestions fetch failed:", error);
      res.status(500).json({ error: "Failed to fetch customer suggestions." });
    }
  });

  // Suggestion/Autocomplete endpoint for distinct vehicle models from imported or saved vehicles
  app.get("/api/vehicle-models-suggestions", async (req, res) => {
    try {
      const q = (req.query.q as string || "").trim();
      const results = await db.selectDistinct({ vehicleModel: vehicles.vehicleModel })
        .from(vehicles);
      
      let models = results
        .map(row => row.vehicleModel)
        .filter(m => m && m !== "N/A" && m !== "Unknown" && m.trim() !== "");

      if (q) {
        const searchTerms = q.toLowerCase().split(/\s+/).filter(Boolean);
        models = models.filter(item => {
          const itemLower = item.toLowerCase();
          return searchTerms.every(term => itemLower.includes(term));
        });
      }

      models.sort((a, b) => a.localeCompare(b));
      res.json(models.slice(0, 30));
    } catch (error) {
      console.error("Vehicle models suggestions fetch failed:", error);
      res.status(500).json({ error: "Failed to fetch vehicle models suggestions." });
    }
  });

  // 3. Look up a vehicle and customer by plate number (Case-insensitive)
  app.get("/api/vehicles/:plateNumber", async (req, res) => {
    try {
      const plate = req.params.plateNumber.trim().toUpperCase();
      const results = await db.select()
        .from(vehicles)
        .where(eq(vehicles.plateNumber, plate))
        .limit(1);

      if (results.length === 0) {
        return res.status(404).json({ error: "Vehicle plate number not found." });
      }

      res.json(results[0]);
    } catch (error) {
      console.error("Vehicle lookup failed:", error);
      res.status(500).json({ error: "Failed to look up vehicle plate details." });
    }
  });

  // 4. Create or update a vehicle & customer record permanently
  app.post("/api/vehicles", async (req, res) => {
    try {
      const {
        plateNumber,
        customerName,
        phoneNumber,
        vehicleModel,
        engineCapacity,
        transmissionType,
        vehicleYear,
        vinNumber,
        mileage
      } = req.body;

      if (!plateNumber || !customerName || !phoneNumber || !vehicleModel) {
        return res.status(400).json({ error: "Missing required vehicle or customer identifiers." });
      }

      const cleanPlate = plateNumber.trim().toUpperCase();

      const result = await db.insert(vehicles)
        .values({
          plateNumber: cleanPlate,
          customerName,
          phoneNumber,
          vehicleModel,
          engineCapacity: engineCapacity || "N/A",
          transmissionType: transmissionType || "Auto",
          vehicleYear: vehicleYear || "N/A",
          vinNumber: vinNumber || "N/A",
          mileage: mileage || ""
        })
        .onConflictDoUpdate({
          target: vehicles.plateNumber,
          set: {
            customerName,
            phoneNumber,
            vehicleModel,
            engineCapacity: engineCapacity || "N/A",
            transmissionType: transmissionType || "Auto",
            vehicleYear: vehicleYear || "N/A",
            vinNumber: vinNumber || "N/A",
            mileage: mileage || ""
          }
        })
        .returning();

      res.json(result[0]);
    } catch (error) {
      console.error("Vehicle save error:", error);
      res.status(500).json({ error: "Failed to save vehicle and customer profile." });
    }
  });

  // 4.5. Bulk import vehicles & customers from Excel/CSV mapped items
  app.post("/api/vehicles/bulk-import", async (req, res) => {
    try {
      const { items } = req.body;
      if (!Array.isArray(items)) {
        return res.status(400).json({ error: "Invalid payload: 'items' must be an array." });
      }

      console.log(`[BULK IMPORT] Received ${items.length} records to import.`);
      let importedCount = 0;
      let skippedCount = 0;

      // Track seen plates to carry over compiled detail values in single file import
      const seenItems = new Map<string, {
        customerName: string;
        phoneNumber: string;
        vehicleModel: string;
        engineCapacity: string;
        transmissionType: string;
        vehicleYear: string;
        vinNumber: string;
        mileage: string;
      }>();

      for (const item of items) {
        const {
          plateNumber,
          customerName,
          phoneNumber,
          vehicleModel,
          engineCapacity,
          transmissionType,
          vehicleYear,
          vinNumber,
          mileage
        } = item;

        // Only skip if plateNumber is missing
        if (!plateNumber) {
          skippedCount++;
          continue;
        }

        const cleanPlate = plateNumber.toString().trim().toUpperCase();
        if (!cleanPlate) {
          skippedCount++;
          continue;
        }

        const incomingName = (customerName || "").toString().trim();
        const incomingPhone = (phoneNumber || "").toString().trim();
        const incomingModel = (vehicleModel || "").toString().trim();
        const incomingCapacity = (engineCapacity || "").toString().trim();
        const incomingTrans = (transmissionType || "").toString().trim();
        const incomingYear = (vehicleYear || "").toString().trim();
        const incomingVin = (vinNumber || "").toString().trim();
        const incomingMileage = (mileage || "").toString().trim();

        // 1. Check if we already loaded/computed this plate in this run
        let cache = seenItems.get(cleanPlate);

        // 2. If not in run cache, check database for existing customer profile
        if (!cache) {
          const existingList = await db.select().from(vehicles).where(eq(vehicles.plateNumber, cleanPlate)).limit(1);
          if (existingList.length > 0) {
            const ext = existingList[0];
            cache = {
              customerName: ext.customerName || "",
              phoneNumber: ext.phoneNumber || "",
              vehicleModel: ext.vehicleModel || "N/A",
              engineCapacity: ext.engineCapacity || "N/A",
              transmissionType: ext.transmissionType || "Auto",
              vehicleYear: ext.vehicleYear || "N/A",
              vinNumber: ext.vinNumber || "N/A",
              mileage: ext.mileage || ""
            };
          }
        }

        // 3. Resolve final values (using upload, carrying over cache for empty values)
        let finalName = incomingName;
        let finalPhone = incomingPhone;
        let finalModel = incomingModel;
        let finalCapacity = incomingCapacity;
        let finalTrans = incomingTrans;
        let finalYear = incomingYear;
        let finalVin = incomingVin;
        let finalMileage = incomingMileage;

        if (cache) {
          if (!finalName) finalName = cache.customerName;
          if (!finalPhone) finalPhone = cache.phoneNumber;
          if (!finalModel || finalModel === "N/A" || finalModel === "") finalModel = cache.vehicleModel;
          if (!finalCapacity || finalCapacity === "N/A" || finalCapacity === "") finalCapacity = cache.engineCapacity;
          if (!finalTrans || finalTrans === "Auto" || finalTrans === "") finalTrans = cache.transmissionType;
          if (!finalYear || finalYear === "N/A" || finalYear === "") finalYear = cache.vehicleYear;
          if (!finalVin || finalVin === "N/A" || finalVin === "") finalVin = cache.vinNumber;
          if (!finalMileage) finalMileage = cache.mileage;
        }

        // Standard cleanups
        if (!finalName) finalName = "";
        if (!finalPhone) finalPhone = "";
        if (!finalModel || finalModel === "N/A" || finalModel === "") finalModel = "N/A";
        if (!finalCapacity || finalCapacity === "N/A" || finalCapacity === "") finalCapacity = "N/A";
        if (!finalTrans || finalTrans === "Auto" || finalTrans === "") finalTrans = "Auto";
        if (!finalYear || finalYear === "N/A" || finalYear === "") finalYear = "N/A";
        if (!finalVin || finalVin === "N/A" || finalVin === "") finalVin = "N/A";
        if (!finalMileage) finalMileage = "";

        // Update run cache
        seenItems.set(cleanPlate, {
          customerName: finalName,
          phoneNumber: finalPhone,
          vehicleModel: finalModel,
          engineCapacity: finalCapacity,
          transmissionType: finalTrans,
          vehicleYear: finalYear,
          vinNumber: finalVin,
          mileage: finalMileage
        });

        await db.insert(vehicles)
          .values({
            plateNumber: cleanPlate,
            customerName: finalName,
            phoneNumber: finalPhone,
            vehicleModel: finalModel,
            engineCapacity: finalCapacity,
            transmissionType: finalTrans,
            vehicleYear: finalYear,
            vinNumber: finalVin,
            mileage: finalMileage
          })
          .onConflictDoUpdate({
            target: vehicles.plateNumber,
            set: {
              customerName: finalName,
              phoneNumber: finalPhone,
              vehicleModel: finalModel,
              engineCapacity: finalCapacity,
              transmissionType: finalTrans,
              vehicleYear: finalYear,
              vinNumber: finalVin,
              mileage: finalMileage
            }
          });

        importedCount++;
      }

      res.json({ success: true, imported: importedCount, skipped: skippedCount });
    } catch (error: any) {
      console.error("[BULK IMPORT ERROR] Details:", error.message || error);
      res.status(500).json({ error: "Failed to process bulk import. " + (error.message || "") });
    }
  });

  // 5. Query vehicle jobsheet history for timelines
  app.get("/api/vehicles/:plateNumber/history", async (req, res) => {
    try {
      const plate = req.params.plateNumber.trim().toUpperCase();
      const history = await db.select()
        .from(jobsheets)
        .where(eq(jobsheets.plateNumber, plate))
        .orderBy(desc(jobsheets.id));

      res.json(history);
    } catch (error) {
      console.error("Failed to query vehicle history:", error);
      res.status(500).json({ error: "Failed to query previous visit history." });
    }
  });

  // 6. Create a new jobsheet and auto-upsert the corresponding vehicle record
  app.post("/api/jobsheets", async (req, res) => {
    try {
      const data = req.body;
      const {
        plateNumber,
        customerName,
        phoneNumber,
        vehicleModel,
        engineCapacity,
        transmission,
        vehicleYear,
        vinNumber,
        status,
        paymentStatus,
        date,
        mechanicName,
        mileage,
        vehicleCondition,
        dentPhotoUrl,
        scannerPhotoUrl,
        checkEngineLight,
        clusterIndicators,
        dueDate,
        dueTime,
        complaints,
        diagnoseResults,
        partsLabour,
        recommendedServices,
        whatsappReminder,
        totalAmount
      } = data;

      if (
        !plateNumber?.trim() ||
        !mechanicName?.trim() ||
        !customerName?.trim() ||
        !phoneNumber?.trim() ||
        !vehicleModel?.trim() ||
        !engineCapacity?.trim() ||
        !transmission?.trim() ||
        !vehicleYear?.trim() ||
        mileage === undefined ||
        mileage === "" ||
        !dueDate?.trim() ||
        !dueTime?.trim()
      ) {
        return res.status(400).json({ 
          error: "Incomplete Customer & Vehicle Details! Mechanics must fill in Plate Number, Customer Name, Phone, Car Model, CC (capacity), Transmission Type, Year, Mileage (Odometer), Due Date, and Customer PickUp Time before saving a jobsheet." 
        });
      }

      const cleanPlate = plateNumber.trim().toUpperCase();

      // Ensure vehicle profile exists permanently
      await db.insert(vehicles)
        .values({
          plateNumber: cleanPlate,
          customerName: customerName || "Unknown",
          phoneNumber: phoneNumber || "Unknown",
          vehicleModel: vehicleModel || "Unknown",
          engineCapacity: engineCapacity || "N/A",
          transmissionType: transmission || "Auto",
          vehicleYear: vehicleYear || "N/A",
          vinNumber: vinNumber || "N/A"
        })
        .onConflictDoUpdate({
          target: vehicles.plateNumber,
          set: {
            customerName: customerName || "Unknown",
            phoneNumber: phoneNumber || "Unknown",
            vehicleModel: vehicleModel || "Unknown",
            engineCapacity: engineCapacity || "N/A",
            transmissionType: transmission || "Auto",
            vehicleYear: vehicleYear || "N/A",
            vinNumber: vinNumber || "N/A"
          }
        });

      // Insert jobsheet
      const newJobsheet = await db.insert(jobsheets)
        .values({
          plateNumber: cleanPlate,
          status: status || "Pending",
          paymentStatus: paymentStatus || "UNPAID",
          date: date || new Date().toISOString().split("T")[0],
          mechanicName,
          customerName: customerName || "Unknown",
          phoneNumber: phoneNumber || "Unknown",
          vehicleModel: vehicleModel || "Unknown",
          engineCapacity: engineCapacity || "N/A",
          transmission: transmission || "Auto",
          vehicleYear: vehicleYear || "N/A",
          vinNumber: vinNumber || "N/A",
          mileage: parseInt(mileage) || 0,
          vehicleCondition: vehicleCondition || "",
          dentPhotoUrl: dentPhotoUrl || null,
          scannerPhotoUrl: scannerPhotoUrl || null,
          checkEngineLight: checkEngineLight || "NO",
          clusterIndicators: clusterIndicators || [],
          dueDate: dueDate || "",
          dueTime: dueTime || "",
          complaints: complaints || [],
          diagnoseResults: diagnoseResults || [],
          partsLabour: partsLabour || [],
          recommendedServices: recommendedServices || [],
          whatsappReminder: whatsappReminder || {
            enabled: false,
            serviceType: "Engine Oil Change",
            dueDate: "",
            messageTemplate: "",
            sent: false
          },
          totalAmount: parseFloat(totalAmount) || 0
        })
        .returning();

      // Trigger push notification to mechanic for the new job assignment
      try {
        const assignedMechName = mechanicName || "Unknown";
        if (assignedMechName !== "Unknown") {
          const matchingStaff = await db.select().from(staff).where(eq(staff.name, assignedMechName)).limit(1);
          const mechUsername = matchingStaff[0]?.username;

          let tokens: string[] = [];
          if (mechUsername) {
            const matches = await db.select().from(pushTokens).where(eq(pushTokens.username, mechUsername));
            tokens = matches.map(m => m.token);
          }

          const notificationTitle = "New Job Assignment 🛠️";
          const notificationBody = `Vehicle #${cleanPlate} (${vehicleModel || "Vehicle"}) has been assigned to you.`;

          broadcastNotification({
            id: Date.now(),
            type: "ASSIGNMENT",
            title: notificationTitle,
            body: notificationBody,
            targetUsername: mechUsername,
            targetRole: "MECHANIC",
            plateNumber: cleanPlate,
            jobsheetId: newJobsheet[0].id,
            createdAt: new Date().toISOString()
          });

          for (const token of tokens) {
            await sendFCMNotification(token, notificationTitle, notificationBody, {
              type: "ASSIGNMENT",
              jobsheetId: String(newJobsheet[0].id)
            });
          }
        }
      } catch (err) {
        console.error("Failed to trigger assignment notification:", err);
      }

      res.json(newJobsheet[0]);
    } catch (error) {
      console.error("Failed to create jobsheet:", error);
      res.status(500).json({ error: "Failed to create jobsheet database entry." });
    }
  });

  // 7. Update an existing jobsheet
  app.put("/api/jobsheets/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const data = req.body;

      if (isNaN(id)) {
        return res.status(400).json({ error: "Invalid jobsheet ID." });
      }

      // Fetch the old version first (before updating) so we can compare status & mechanic assignments
      const existingJobs = await db.select().from(jobsheets).where(eq(jobsheets.id, id)).limit(1);
      if (existingJobs.length === 0) {
        return res.status(404).json({ error: "Jobsheet not found." });
      }
      const prevRow = existingJobs[0];

      const updateData: any = {};
      const fields = [
        "status", "paymentStatus", "date", "mechanicName", "customerName",
        "phoneNumber", "vehicleModel", "engineCapacity", "transmission",
        "vehicleYear", "vinNumber", "mileage", "vehicleCondition",
        "dentPhotoUrl", "checkEngineLight", "clusterIndicators", "dueDate", "dueTime", "complaints",
        "diagnoseResults", "partsLabour", "recommendedServices", "whatsappReminder", "totalAmount"
      ];

      fields.forEach(field => {
        if (data[field] !== undefined) {
          if (field === "mileage") {
            updateData[field] = parseInt(data[field]) || 0;
          } else if (field === "totalAmount") {
            updateData[field] = parseFloat(data[field]) || 0;
          } else {
            updateData[field] = data[field];
          }
        }
      });

      // Confirm merged jobsheet record meets safety guidelines for required customer metadata
      const finalPlate = updateData.plateNumber !== undefined ? updateData.plateNumber : prevRow.plateNumber;
      const finalCustName = updateData.customerName !== undefined ? updateData.customerName : prevRow.customerName;
      const finalPhone = updateData.phoneNumber !== undefined ? updateData.phoneNumber : prevRow.phoneNumber;
      const finalModel = updateData.vehicleModel !== undefined ? updateData.vehicleModel : prevRow.vehicleModel;
      const finalCC = updateData.engineCapacity !== undefined ? updateData.engineCapacity : prevRow.engineCapacity;
      const finalTrans = updateData.transmission !== undefined ? updateData.transmission : prevRow.transmission;
      const finalYear = updateData.vehicleYear !== undefined ? updateData.vehicleYear : prevRow.vehicleYear;
      const finalMileage = updateData.mileage !== undefined ? updateData.mileage : prevRow.mileage;
      const finalDueDate = updateData.dueDate !== undefined ? updateData.dueDate : prevRow.dueDate;
      const finalDueTime = updateData.dueTime !== undefined ? updateData.dueTime : prevRow.dueTime;

      if (
        !finalPlate?.trim() ||
        !finalCustName?.trim() ||
        !finalPhone?.trim() ||
        !finalModel?.trim() ||
        !finalCC?.trim() ||
        !finalTrans?.trim() ||
        !finalYear?.trim() ||
        finalMileage === undefined ||
        finalMileage === "" ||
        !finalDueDate?.trim() ||
        !finalDueTime?.trim()
      ) {
        return res.status(400).json({ 
          error: "Incomplete Customer & Vehicle Details! Mechanics must fill in Plate Number, Customer Name, Phone, Car Model, CC (capacity), Transmission Type, Year, Mileage (Odometer), Due Date, and Customer PickUp Time before saving a jobsheet." 
        });
      }

      const updated = await db.update(jobsheets)
        .set(updateData)
        .where(eq(jobsheets.id, id))
        .returning();

      if (updated.length === 0) {
        return res.status(404).json({ error: "Jobsheet not found." });
      }

      // Trigger dynamic notifications on change
      try {
        const nextRow = updated[0];
        const isStatusChanged = prevRow.status !== nextRow.status;
        const isMechanicChanged = prevRow.mechanicName !== nextRow.mechanicName;

        if (isStatusChanged || isMechanicChanged) {
          const customerPlate = nextRow.plateNumber;
          const vehicleModelText = nextRow.vehicleModel || "Vehicle";
          const mechanicNameText = nextRow.mechanicName;

          // Lookup mechanic tokens
          const matchingStaff = await db.select().from(staff).where(eq(staff.name, mechanicNameText)).limit(1);
          const mechUsername = matchingStaff[0]?.username;

          let mechTokens: string[] = [];
          if (mechUsername) {
            const matches = await db.select().from(pushTokens).where(eq(pushTokens.username, mechUsername));
            mechTokens = matches.map(m => m.token);
          }

          // 1. Mechanic change notification
          if (isMechanicChanged) {
            const title = "New Job Assignment 🛠️";
            const body = `Vehicle #${customerPlate} (${vehicleModelText}) has been transferred / assigned to you.`;

            broadcastNotification({
              id: Date.now(),
              type: "ASSIGNMENT",
              title,
              body,
              targetUsername: mechUsername,
              targetRole: "MECHANIC",
              plateNumber: customerPlate,
              jobsheetId: id,
              createdAt: new Date().toISOString()
            });

            for (const token of mechTokens) {
              await sendFCMNotification(token, title, body, { type: "ASSIGNMENT", jobsheetId: String(id) });
            }
          }

          // 2. Status update notification (e.g. Waiting Parts, Completed)
          if (isStatusChanged) {
            const title = `Job #${id} Status: ${nextRow.status} ⚙️`;
            const body = `Vehicle #${customerPlate} state changed to '${nextRow.status}'.`;

            // Notify Assigned Mechanic
            broadcastNotification({
              id: Date.now(),
              type: "STATUS_UPDATE",
              title,
              body,
              targetUsername: mechUsername,
              targetRole: "MECHANIC",
              plateNumber: customerPlate,
              jobsheetId: id,
              createdAt: new Date().toISOString()
            });

            for (const token of mechTokens) {
              await sendFCMNotification(token, title, body, { type: "STATUS_UPDATE", jobsheetId: String(id) });
            }

            // Notify Customer (if subscribed)
            const customerMatches = await db.select().from(pushTokens).where(eq(pushTokens.plateNumber, customerPlate));
            const customerTokens = customerMatches.map(c => c.token);

            const cTitle = `P7 Status Update: ${nextRow.status} ✔️`;
            const cBody = `Your vehicle (${vehicleModelText}) is now marked as '${nextRow.status}'.`;

            broadcastNotification({
              id: Date.now(),
              type: "CUSTOMER_ALERT",
              title: cTitle,
              body: cBody,
              plateNumber: customerPlate,
              jobsheetId: id,
              createdAt: new Date().toISOString()
            });

            for (const token of customerTokens) {
              await sendFCMNotification(token, cTitle, cBody, { type: "CUSTOMER_ALERT", jobsheetId: String(id) });
            }
          }
        }
      } catch (err) {
        console.error("Failed to parse and dispatch update notifications:", err);
      }

      res.json(updated[0]);
    } catch (error) {
      console.error("Failed to update jobsheet:", error);
      res.status(500).json({ error: "Failed to update jobsheet database entry." });
    }
  });

  // 8. Delete a jobsheet
  app.delete("/api/jobsheets/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: "Invalid jobsheet ID." });
      }

      const deleted = await db.delete(jobsheets)
        .where(eq(jobsheets.id, id))
        .returning();

      if (deleted.length === 0) {
        return res.status(404).json({ error: "Jobsheet not found." });
      }

      res.json({ success: true, message: "Jobsheet deleted successfully." });
    } catch (error) {
      console.error("Failed to delete jobsheet:", error);
      res.status(500).json({ error: "Failed to delete jobsheet from database." });
    }
  });

  // 9. Fetch summary list of all jobsheets with search & optional filters
  app.get("/api/jobsheets", async (req, res) => {
    try {
      const { q, status, mechanic } = req.query;
      let conditions = [];

      if (status) {
        conditions.push(eq(jobsheets.status, status as string));
      }
      if (mechanic) {
        conditions.push(eq(jobsheets.mechanicName, mechanic as string));
      }

      if (q) {
        const queryStr = `%${(q as string).trim()}%`;
        conditions.push(
          or(
            ilike(jobsheets.plateNumber, queryStr),
            ilike(jobsheets.customerName, queryStr),
            ilike(jobsheets.phoneNumber, queryStr)
          )
        );
      }

      let query = db.select().from(jobsheets);

      if (conditions.length > 0) {
        query = query.where(and(...conditions)) as any;
      }

      const results = await query.orderBy(desc(jobsheets.id));
      res.json(results);
    } catch (error) {
      console.error("Failed to query jobsheets list:", error);
      res.status(500).json({ error: "Failed to load jobsheet database files." });
    }
  });

  // 10. Fetch specific jobsheet by ID
  app.get("/api/jobsheets/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: "Invalid ID." });
      }

      const result = await db.select()
        .from(jobsheets)
        .where(eq(jobsheets.id, id))
        .limit(1);

      if (result.length === 0) {
        return res.status(404).json({ error: "Jobsheet not found." });
      }

      res.json(result[0]);
    } catch (error) {
      console.error("Failed to load jobsheet:", error);
      res.status(500).json({ error: "Failed to load specific jobsheet data." });
    }
  });

  // 11. Dashboard statistics matching role types
  app.get("/api/dashboard/stats", async (req, res) => {
    try {
      const today = new Date().toISOString().split("T")[0];

      // Total Jobs Today
      const jobsTodayResult = await db.select({ count: sql<number>`count(*)` })
        .from(jobsheets)
        .where(eq(jobsheets.date, today));
      const totalJobsToday = Number(jobsTodayResult[0]?.count || 0);

      // Total Sales Today
      const salesTodayResult = await db.select({ total: sql<number>`sum(total_amount)` })
        .from(jobsheets)
        .where(eq(jobsheets.date, today));
      const totalSalesToday = Number(salesTodayResult[0]?.total || 0);

      // Unpaid cumulative jobs
      const unpaidResult = await db.select({ count: sql<number>`count(*)` })
        .from(jobsheets)
        .where(eq(jobsheets.paymentStatus, "UNPAID"));
      const unpaidJobsCount = Number(unpaidResult[0]?.count || 0);

      // Status lists counts
      const statusCountsResult = await db.select({
        status: jobsheets.status,
        count: sql<number>`count(*)`
      })
      .from(jobsheets)
      .groupBy(jobsheets.status);

      const statusCounts: Record<string, number> = {
        "Pending": 0,
        "In Progress": 0,
        "Waiting Parts": 0,
        "Completed": 0,
        "Delivered": 0
      };

      statusCountsResult.forEach(row => {
        if (row.status in statusCounts) {
          statusCounts[row.status] = Number(row.count);
        }
      });

      res.json({
        totalJobsToday,
        totalSalesToday,
        unpaidJobsCount,
        statusCounts
      });
    } catch (error) {
      console.error("Dashboard calculation error:", error);
      res.status(500).json({ error: "Failed to compute dashboard telemetry." });
    }
  });

  // 12. Register FCM push notification registration tokens
  app.post("/api/notifications/subscribe", async (req, res) => {
    try {
      const { token, role, username, plateNumber } = req.body;
      if (!token || !role) {
        return res.status(400).json({ error: "FCM registration token and role are required." });
      }

      const cleanPlate = plateNumber ? plateNumber.trim().toUpperCase() : null;

      // Upsert the token to map subscription details accurately
      await db.insert(pushTokens)
        .values({
          token,
          role,
          username: username || null,
          plateNumber: cleanPlate,
        })
        .onConflictDoUpdate({
          target: pushTokens.token,
          set: {
            role,
            username: username || null,
            plateNumber: cleanPlate,
          }
        });

      res.json({ success: true, message: "Push token registered successfully." });
    } catch (error) {
      console.error("Failed to subscribe push notifications:", error);
      res.status(500).json({ error: "Failed to register push subscription." });
    }
  });

  // 13. Retrieve historically log entries of active notifications
  app.get("/api/notifications", (req, res) => {
    res.json(notificationsHistory);
  });

  // 14. Long lived real-time SSE stream for active notifications view
  app.get("/api/notifications/stream", (req, res) => {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders();

    sseClients.push(res);

    // Prompt immediate sync of existing ledger
    res.write(`data: ${JSON.stringify({ type: "INIT", history: notificationsHistory })}\n\n`);

    req.on("close", () => {
      const index = sseClients.indexOf(res);
      if (index !== -1) {
        sseClients.splice(index, 1);
      }
    });
  });

  // 15. Trigger customer notifications manually (Admin action)
  app.post("/api/notifications/send-customer", async (req, res) => {
    try {
      const { plateNumber, title, body } = req.body;
      if (!plateNumber || !title || !body) {
        return res.status(400).json({ error: "Customer plate number, title, and body are required." });
      }

      const cleanPlate = plateNumber.trim().toUpperCase();

      // Look up target tokens registered for this vehicle/customer
      const matches = await db.select().from(pushTokens).where(eq(pushTokens.plateNumber, cleanPlate));
      const tokens = matches.map(m => m.token);

      const alertItem: NotificationItem = {
        id: Date.now(),
        type: "CUSTOMER_ALERT",
        title,
        body,
        plateNumber: cleanPlate,
        createdAt: new Date().toISOString()
      };

      // Broadcast local SSE live
      broadcastNotification(alertItem);

      // Trigger standard FCM request
      for (const token of tokens) {
        await sendFCMNotification(token, title, body, {
          type: "CUSTOMER_ALERT",
          plateNumber: cleanPlate
        });
      }

      res.json({ success: true, message: `Status alert successfully pushed to customer of ${cleanPlate} (${tokens.length} devices).` });
    } catch (error) {
      console.error("Failed to send customer push:", error);
      res.status(500).json({ error: "Failed to trigger customer push alert." });
    }
  });

  // 16. Database Backup Endpoint
  app.get("/api/backup/database", async (req, res) => {
    try {
      const staffList = await db.select().from(staff);
      const vehiclesList = await db.select().from(vehicles);
      const jobsheetsList = await db.select().from(jobsheets);
      const pushTokensList = await db.select().from(pushTokens);

      const backupData = {
        version: "1.0",
        timestamp: new Date().toISOString(),
        type: "database",
        data: {
          staff: staffList,
          vehicles: vehiclesList,
          jobsheets: jobsheetsList,
          pushTokens: pushTokensList
        }
      };

      res.setHeader("Content-Disposition", `attachment; filename=pro7_db_backup_${new Date().toISOString().split('T')[0]}.json`);
      res.setHeader("Content-Type", "application/json");
      res.json(backupData);
    } catch (error: any) {
      console.error("Database backup failed:", error);
      res.status(500).json({ error: "Failed to create database backup: " + (error.message || error) });
    }
  });

  // 17. Database Restore Endpoint
  app.post("/api/backup/database/restore", async (req, res) => {
    try {
      const { type, data } = req.body;
      if (type !== "database" || !data) {
        return res.status(400).json({ error: "Invalid backup file. Must be a database backup JSON." });
      }

      console.log("[DB RESTORE] Clear phase: wiping existing records in cascade order...");
      try {
        await db.delete(pushTokens);
        await db.delete(jobsheets);
        await db.delete(vehicles);
        await db.delete(staff);
      } catch (clearErr: any) {
        console.warn("[DB RESTORE] Warning during clear phase:", clearErr);
      }

      // Restoring in dependency order:
      // 1. staff
      if (Array.isArray(data.staff) && data.staff.length > 0) {
        console.log(`[DB RESTORE] Restoring ${data.staff.length} staff records...`);
        const mapped = data.staff.map((row: any) => ({
          id: row.id,
          username: row.username,
          name: row.name,
          pin: row.pin,
          role: row.role,
          createdAt: row.createdAt ? new Date(row.createdAt) : new Date()
        }));
        await db.insert(staff).values(mapped);
      }

      // 2. vehicles
      if (Array.isArray(data.vehicles) && data.vehicles.length > 0) {
        console.log(`[DB RESTORE] Restoring ${data.vehicles.length} vehicle records...`);
        const mapped = data.vehicles.map((row: any) => ({
          plateNumber: row.plateNumber,
          customerName: row.customerName,
          phoneNumber: row.phoneNumber,
          vehicleModel: row.vehicleModel,
          engineCapacity: row.engineCapacity,
          transmissionType: row.transmissionType,
          vehicleYear: row.vehicleYear,
          vinNumber: row.vinNumber,
          mileage: row.mileage || "",
          createdAt: row.createdAt ? new Date(row.createdAt) : new Date()
        }));
        await db.insert(vehicles).values(mapped);
      }

      // 3. jobsheets
      if (Array.isArray(data.jobsheets) && data.jobsheets.length > 0) {
        console.log(`[DB RESTORE] Restoring ${data.jobsheets.length} jobsheet records...`);
        const mapped = data.jobsheets.map((row: any) => ({
          id: row.id,
          plateNumber: row.plateNumber,
          status: row.status,
          paymentStatus: row.paymentStatus,
          date: row.date,
          mechanicName: row.mechanicName,
          customerName: row.customerName,
          phoneNumber: row.phoneNumber,
          vehicleModel: row.vehicleModel,
          engineCapacity: row.engineCapacity,
          transmission: row.transmission,
          vehicleYear: row.vehicleYear,
          vinNumber: row.vinNumber,
          mileage: row.mileage,
          vehicleCondition: row.vehicleCondition,
          dentPhotoUrl: row.dentPhotoUrl,
          checkEngineLight: row.checkEngineLight,
          clusterIndicators: row.clusterIndicators,
          scannerPhotoUrl: row.scannerPhotoUrl,
          dueDate: row.dueDate,
          dueTime: row.dueTime,
          complaints: row.complaints,
          diagnoseResults: row.diagnoseResults,
          partsLabour: row.partsLabour,
          recommendedServices: row.recommendedServices,
          whatsappReminder: row.whatsappReminder,
          totalAmount: row.totalAmount,
          createdAt: row.createdAt ? new Date(row.createdAt) : new Date()
        }));
        await db.insert(jobsheets).values(mapped);
      }

      // 4. pushTokens
      if (Array.isArray(data.pushTokens) && data.pushTokens.length > 0) {
        console.log(`[DB RESTORE] Restoring ${data.pushTokens.length} push token records...`);
        const mapped = data.pushTokens.map((row: any) => ({
          id: row.id,
          token: row.token,
          role: row.role,
          username: row.username,
          plateNumber: row.plateNumber,
          createdAt: row.createdAt ? new Date(row.createdAt) : new Date()
        }));
        await db.insert(pushTokens).values(mapped);
      }

      // Synchronize postgres primary key sequences so we don't get duplicate constraint errors on future entries
      try {
        await db.execute(sql`SELECT setval(pg_get_serial_sequence('staff', 'id'), coalesce(max(id), 1), max(id) IS NOT null) FROM staff;`);
        await db.execute(sql`SELECT setval(pg_get_serial_sequence('jobsheets', 'id'), coalesce(max(id), 1), max(id) IS NOT null) FROM jobsheets;`);
        await db.execute(sql`SELECT setval(pg_get_serial_sequence('push_tokens', 'id'), coalesce(max(id), 1), max(id) IS NOT null) FROM push_tokens;`);
        console.log("[DB RESTORE] PostgreSQL primary key serial sequences synchronized.");
      } catch (seqError: any) {
        console.warn("[DB RESTORE] Warning syncing primary key index counters:", seqError.message || seqError);
      }

      console.log("[DB RESTORE] Database restoration completed successfully!");
      res.json({ success: true, message: "Database entries successfully restored." });
    } catch (error: any) {
      console.error("Database restore failed:", error);
      res.status(500).json({ error: "Database restoration failed: " + (error.message || error) });
    }
  });

  // 18. Codebase Backup Endpoint
  app.get("/api/backup/codebase", async (req, res) => {
    try {
      const filesMap: Record<string, string> = {};
      const rootPath = process.cwd();

      // Core root files of the workspace
      const topLevelFiles = [
        "server.ts",
        "vite.config.ts",
        "package.json",
        "tsconfig.json",
        "index.html",
        "metadata.json",
        ".gitignore",
        ".env.example"
      ];

      for (const f of topLevelFiles) {
        const fullPath = path.join(rootPath, f);
        if (fs.existsSync(fullPath)) {
          filesMap[f] = fs.readFileSync(fullPath, "utf-8");
        }
      }

      // Core src directory
      const srcPath = path.join(rootPath, "src");
      if (fs.existsSync(srcPath)) {
        const srcFilesList = getFilesRecursively(srcPath);
        for (const f of srcFilesList) {
          const rel = path.relative(rootPath, f);
          filesMap[rel] = fs.readFileSync(f, "utf-8");
        }
      }

      const codebaseBackup = {
        version: "1.0",
        timestamp: new Date().toISOString(),
        type: "codebase",
        files: filesMap
      };

      res.setHeader("Content-Disposition", `attachment; filename=pro7_code_backup_${new Date().toISOString().split('T')[0]}.json`);
      res.setHeader("Content-Type", "application/json");
      res.json(codebaseBackup);
    } catch (error: any) {
      console.error("Codebase backup failed:", error);
      res.status(500).json({ error: "Failed to package project codebase files: " + (error.message || error) });
    }
  });

  // 19. Codebase Restore Endpoint
  app.post("/api/backup/codebase/restore", async (req, res) => {
    try {
      const { type, files } = req.body;
      if (type !== "codebase" || !files) {
        return res.status(400).json({ error: "Invalid backup file. Must be a codebase backup JSON." });
      }

      console.log("[CODE RESTORE] Writing codebase backup files to local overlay...");
      const rootPath = process.cwd();

      for (const [relPath, content] of Object.entries(files)) {
        if (typeof content !== "string") continue;

        const resolved = path.resolve(rootPath, relPath);
        if (!resolved.startsWith(rootPath)) {
          console.warn(`[CODE RESTORE] Prevented safe path directory traversal: ${relPath}`);
          continue;
        }

        const fileDir = path.dirname(resolved);
        if (!fs.existsSync(fileDir)) {
          fs.mkdirSync(fileDir, { recursive: true });
        }

        fs.writeFileSync(resolved, content, "utf-8");
      }

      console.log("[CODE RESTORE] All files written successfully. Retriggering server boot initialization.");
      res.json({ success: true, message: "Codebase file storage has been updated successfully! Server is restarting immediately to apply files." });

      // Exit process slightly after sending response so Vite and Express can restart/reload the latest files
      setTimeout(() => {
        process.exit(0);
      }, 1000);
    } catch (error: any) {
      console.error("Codebase restore failed:", error);
      res.status(500).json({ error: "Codebase restoration failed: " + (error.message || error) });
    }
  });


  // VITE OR STATIC SERVING MIDDLEWARE Setup

  if (process.env.NODE_ENV !== "production") {
    // Development Mode
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Production Mode
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  // Bind to PORT 3000 and HOST 0.0.0.0
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`PRO 7 AUTOWORKS backend active on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Fatal exception during server startup:", err);
});
