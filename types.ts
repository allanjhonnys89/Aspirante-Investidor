
export interface GroundingSource {
  title: string;
  uri: string;
}

export interface MarketIndicator {
  name: string;
  value: string;
  trend: 'up' | 'down' | 'stable';
  sources?: GroundingSource[];
}

export interface Currency {
  code: string;
  name: string;
  price: number;
  sources?: GroundingSource[];
}

export interface CryptoAsset {
  id: string;
  symbol: string;
  name: string;
  price: number;
  change24h: number;
  sources?: GroundingSource[];
}

export interface HistoricalData {
  ipca: number;
  selic: number;
  cdi: number;
  period: string;
  sources?: GroundingSource[];
}

export interface SimulationResult {
  grossRate: number;
  netRate: number;
  realNetRate: number;
  taxAmount: number;
  taxRate: number;
  periodMonths: number;
  inflationRef: number;
}

export interface User {
  id: string;
  name: string;
  email: string;
  isLoggedIn: boolean;
}

export interface SavedSimulation extends SimulationResult {
  id: string;
  timestamp: number;
}

export interface SavedSearch {
  id: string;
  month: string;
  year: string;
  data: HistoricalData;
  timestamp: number;
}
