declare module "pg" {
  export interface ClientConfig {
    connectionString?: string;
    connectionTimeoutMillis?: number;
  }

  export class Client {
    constructor(config?: ClientConfig);
    connect(): Promise<void>;
    query(text: string, values?: unknown[]): Promise<{ rowCount: number | null; rows: unknown[] }>;
    end(): Promise<void>;
  }
}
