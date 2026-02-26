import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import session from "express-session";
import memorystore from "memorystore";

declare module "express-session" {
  interface SessionData {
    userId: string;
  }
}

const MemoryStore = memorystore(session);

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  app.use(session({
    cookie: { maxAge: 86400000 },
    store: new MemoryStore({
      checkPeriod: 86400000
    }),
    resave: false,
    saveUninitialized: false,
    secret: process.env.SESSION_SECRET || 'dev-secret'
  }));

  const requireAuth = (req: any, res: any, next: any) => {
    if (!req.session?.userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    next();
  };

  app.post(api.auth.login.path, async (req, res) => {
    try {
      const input = api.auth.login.input.parse(req.body);
      let user = await storage.getUserByEmail(input.email);
      if (!user) {
        user = await storage.createUser({ 
          email: input.email, 
          name: input.name, 
          avatarUrl: input.avatarUrl 
        });
      }
      req.session.userId = user.id;
      res.json(user);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.get(api.auth.me.path, async (req, res) => {
    if (!req.session?.userId) {
      return res.json(null);
    }
    const user = await storage.getUser(req.session.userId);
    res.json(user || null);
  });

  app.post(api.auth.logout.path, (req, res) => {
    req.session.destroy(() => {
      res.json({ message: "Logged out" });
    });
  });

  app.get(api.user.profile.path, requireAuth, async (req, res) => {
    const user = await storage.getUser(req.session.userId);
    res.json(user);
  });

  app.put(api.user.profile.path, requireAuth, async (req, res) => {
    try {
      const input = api.user.updateProfile.input.parse(req.body);
      const user = await storage.updateUser(req.session.userId, input);
      res.json(user);
    } catch (err) {
       if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
       res.status(500).json({ message: "Internal Error" });
    }
  });

  app.get(api.batches.list.path, requireAuth, async (req, res) => {
    const batches = await storage.getBatches();
    res.json(batches.filter(b => b.userId === req.session.userId));
  });

  app.get(api.batches.get.path, requireAuth, async (req, res) => {
    const batch = await storage.getBatch(req.params.id);
    if (!batch || batch.userId !== req.session.userId) {
      return res.status(404).json({ message: "Batch not found" });
    }
    const addresses = await storage.getAddresses(batch.id);
    res.json({ batch, addresses });
  });

  app.post(api.batches.create.path, requireAuth, async (req, res) => {
    try {
      const input = api.batches.create.input.parse(req.body);
      
      const lines = input.csvData.split('\n').filter(l => l.trim().length > 0);
      
      const batch = await storage.createBatch({
        userId: req.session.userId,
        courierType: input.courierType,
        totalRecords: lines.length,
        validRecords: 0,
        duplicateCount: 0,
        errorCount: 0,
      });

      const parsedAddresses = [];
      let valid = 0, errors = 0;

      // Risk Prediction Module (Phase 2)
      const weights = {
        pincode: 25,
        phone: 20,
        state: 15,
        address: 10,
        special: 5,
        bias: 0
      };

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const parts = line.split(',');
        const name = parts[0] || `Record ${i+1}`;
        const phone = parts[1] || '';
        const addressLine = parts[2] || line;
        
        let z_val = weights.bias;
        const suggestions = [];
        
        if (!phone || phone.length < 10) {
          z_val += weights.phone;
          suggestions.push("Invalid phone length");
        }
        if (!addressLine || addressLine.length < 10) {
          z_val += weights.address;
          suggestions.push("Address appears incomplete");
        }
        // Simplified regex for special characters
        if (/[!@#$%^&*()]/.test(addressLine)) {
          z_val += weights.special;
          suggestions.push("Special characters detected");
        }

        // Sigmoid function for probability
        const prob = 1 / (1 + Math.exp(-z_val / 10)); // Scaled z for better spread
        const probPct = Math.round(prob * 100);
        
        let status = 'valid';
        let riskCategory = 'low';
        
        if (probPct > 70) {
          status = 'high_risk';
          riskCategory = 'high';
          errors++;
        } else if (probPct > 30) {
          status = 'warning';
          riskCategory = 'medium';
        } else {
          valid++;
        }

        parsedAddresses.push({
          batchId: batch.id,
          name,
          phone,
          addressLine,
          score: 100 - probPct,
          failureProbability: probPct,
          riskCategory,
          validationStatus: status,
          suggestions,
          duplicateType: 'none',
        });
      }

      await storage.createAddresses(parsedAddresses);
      
      const updatedBatch = await storage.updateBatchStats(batch.id, {
        validRecords: valid,
        errorCount: errors,
      });

      res.status(201).json(updatedBatch);
    } catch(err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      res.status(500).json({ message: "Internal Error" });
    }
  });

  app.post(api.exports.create.path, requireAuth, async (req, res) => {
    try {
      const input = api.exports.create.input.parse(req.body);
      const user = await storage.getUser(req.session.userId);
      if (!user?.senderCity || !user?.senderState) {
        return res.status(400).json({ message: "Incomplete profile: Missing City or State" });
      }

      const exp = await storage.createExport({
        batchId: input.batchId,
        fileType: input.fileType,
        version: 1
      });

      res.json({ url: `/exports/${exp.id}.${input.fileType}`, exportId: exp.id });
    } catch(err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      res.status(500).json({ message: "Internal Error" });
    }
  });

  return httpServer;
}
