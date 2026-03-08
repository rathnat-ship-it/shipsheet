import { users, batches, addresses, exportsTable } from "@shared/schema";
import type { User, InsertUser, Batch, InsertBatch, Address, InsertAddress, Export, InsertExport } from "@shared/schema";
import { db } from "./db";
import { eq } from "drizzle-orm";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, user: Partial<InsertUser>): Promise<User>;

  getBatches(): Promise<Batch[]>;
  getBatch(id: string): Promise<Batch | undefined>;
  createBatch(batch: InsertBatch): Promise<Batch>;
  updateBatchStats(id: string, stats: Partial<InsertBatch>): Promise<Batch>;

  getAddresses(batchId: string): Promise<Address[]>;
  createAddress(address: InsertAddress): Promise<Address>;
  createAddresses(addresses: InsertAddress[]): Promise<Address[]>;

  createExport(exp: InsertExport): Promise<Export>;
}

function ensureDb() {
  if (!db) throw new Error("DATABASE_URL not configured. Use Supabase-only mode or set DATABASE_URL.");
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    ensureDb();
    const [user] = await db!.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    ensureDb();
    const [user] = await db!.select().from(users).where(eq(users.email, email));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    ensureDb();
    const [user] = await db!.insert(users).values(insertUser).returning();
    return user;
  }

  async updateUser(id: string, updateData: Partial<InsertUser>): Promise<User> {
    ensureDb();
    const [user] = await db!.update(users).set(updateData).where(eq(users.id, id)).returning();
    return user;
  }

  async getBatches(): Promise<Batch[]> {
    ensureDb();
    return await db!.select().from(batches);
  }

  async getBatch(id: string): Promise<Batch | undefined> {
    ensureDb();
    const [batch] = await db!.select().from(batches).where(eq(batches.id, id));
    return batch;
  }

  async createBatch(insertBatch: InsertBatch): Promise<Batch> {
    ensureDb();
    const [batch] = await db!.insert(batches).values(insertBatch).returning();
    return batch;
  }

  async updateBatchStats(id: string, stats: Partial<InsertBatch>): Promise<Batch> {
    ensureDb();
    const [batch] = await db!.update(batches).set(stats).where(eq(batches.id, id)).returning();
    return batch;
  }

  async getAddresses(batchId: string): Promise<Address[]> {
    ensureDb();
    return await db!.select().from(addresses).where(eq(addresses.batchId, batchId));
  }

  async createAddress(insertAddress: InsertAddress): Promise<Address> {
    ensureDb();
    const [address] = await db!.insert(addresses).values(insertAddress).returning();
    return address;
  }

  async createAddresses(insertAddresses: InsertAddress[]): Promise<Address[]> {
    if (insertAddresses.length === 0) return [];
    ensureDb();
    return await db!.insert(addresses).values(insertAddresses).returning();
  }

  async createExport(insertExport: InsertExport): Promise<Export> {
    ensureDb();
    const [exp] = await db!.insert(exportsTable).values(insertExport).returning();
    return exp;
  }
}

export const storage = new DatabaseStorage();
