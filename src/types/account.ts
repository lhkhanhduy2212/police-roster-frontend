import type { Officer } from "./officer";

export type AccountRole = "ADMIN" | "COMMANDER" | "USER";

export interface Account {
  id: string; // UUID string from NestJS backend
  username: string;
  fullName: string;
  role: AccountRole;
  officer?: Officer | null;
  officerId?: string; // Optional officer ID if linked
}


