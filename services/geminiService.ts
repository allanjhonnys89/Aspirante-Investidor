
import { GoogleGenAI, Type } from "@google/genai";
import { HistoricalData, MarketIndicator, Currency, CryptoAsset, GroundingSource } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const extractSources = (response: any): GroundingSource[] => {
  return response.candidates?.[0]?.groundingMetadata?.groundingChunks?.map((chunk: any) => ({
    title: chunk.web?.title || 'Fonte de Mercado',
    uri: chunk.web?.uri || '#'
  })) || [];
};

export const getMarketData = async () => {
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: "Qual o valor ATUAL e REAL hoje da taxa Selic, do CDI e do IPCA acumulado de 12 meses no Brasil? Retorne em JSON.",
    config: {
      tools: [{ googleSearch: {} }],
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            value: { type: Type.STRING },
            trend: { type: Type.STRING, description: "up, down, or stable" },
          },
          required: ["name", "value", "trend"]
        }
      }
    }
  });

  try {
    const data = JSON.parse(response.text) as MarketIndicator[];
    const sources = extractSources(response);
    return data.map(item => ({ ...item, sources }));
  } catch (e) {
    console.error("Error parsing market data", e);
    return [];
  }
};

export const getExchangeRates = async (): Promise<Currency[]> => {
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: "Qual a cotação de fechamento ou tempo real atual para USD/BRL, EUR/BRL, GBP/BRL e JPY/BRL? Retorne JSON.",
    config: {
      tools: [{ googleSearch: {} }],
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            code: { type: Type.STRING },
            name: { type: Type.STRING },
            price: { type: Type.NUMBER },
          },
          required: ["code", "name", "price"]
        }
      }
    }
  });

  try {
    const data = JSON.parse(response.text) as Currency[];
    const sources = extractSources(response);
    return data.map(item => ({ ...item, sources }));
  } catch (e) {
    console.error("Error parsing exchange rates", e);
    return [];
  }
};

export const getCryptoRates = async (): Promise<CryptoAsset[]> => {
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: "Qual o preço atual em USD e a variação 24h para Bitcoin (BTC), Ethereum (ETH) e Solana (SOL)? Retorne JSON.",
    config: {
      tools: [{ googleSearch: {} }],
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            symbol: { type: Type.STRING },
            name: { type: Type.STRING },
            price: { type: Type.NUMBER },
            change24h: { type: Type.NUMBER },
          },
          required: ["id", "symbol", "name", "price", "change24h"]
        }
      }
    }
  });

  try {
    const data = JSON.parse(response.text) as CryptoAsset[];
    const sources = extractSources(response);
    return data.map(item => ({ ...item, sources }));
  } catch (e) {
    console.error("Error parsing crypto rates", e);
    return [];
  }
};

export const getHistoricalIndicators = async (month: string, year: string): Promise<HistoricalData | null> => {
  const prompt = `Atue como um especialista financeiro brasileiro. Busque os valores históricos de IPCA, SELIC e CDI para o período de ${month}/${year}. Retorne apenas JSON.`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: {
      tools: [{ googleSearch: {} }],
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          ipca: { type: Type.NUMBER },
          selic: { type: Type.NUMBER },
          cdi: { type: Type.NUMBER },
          period: { type: Type.STRING }
        },
        required: ["ipca", "selic", "cdi", "period"]
      }
    }
  });

  try {
    return JSON.parse(response.text) as HistoricalData;
  } catch (e) {
    return null;
  }
};
