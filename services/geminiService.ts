
import { GoogleGenAI, Type } from "@google/genai";
import { HistoricalData, MarketIndicator, Currency, CryptoAsset, GroundingSource } from "../types";

// Helper to extract JSON from text which might contain surrounding markdown or commentary from search grounding
const safeJsonParse = (text: string) => {
  try {
    const jsonMatch = text.match(/```json\n([\s\S]*?)\n```/) || text.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
    const cleanText = jsonMatch ? (jsonMatch[1] || jsonMatch[0]) : text;
    return JSON.parse(cleanText);
  } catch (e) {
    console.error("Failed to parse JSON response:", e);
    return null;
  }
};

const extractSources = (response: any): GroundingSource[] => {
  return response.candidates?.[0]?.groundingMetadata?.groundingChunks?.map((chunk: any) => ({
    title: chunk.web?.title || 'Fonte de Mercado',
    uri: chunk.web?.uri || '#'
  })) || [];
};

export const getMarketData = async () => {
  // Initialize right before call to ensure latest context/API key
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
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

  const rawText = response.text || '';
  const data = safeJsonParse(rawText) as MarketIndicator[];
  if (!data) return [];
  
  const sources = extractSources(response);
  return data.map(item => ({ ...item, sources }));
};

export const getExchangeRates = async (): Promise<Currency[]> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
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

  const rawText = response.text || '';
  const data = safeJsonParse(rawText) as Currency[];
  if (!data) return [];
  
  const sources = extractSources(response);
  return data.map(item => ({ ...item, sources }));
};

export const getCryptoRates = async (): Promise<CryptoAsset[]> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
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

  const rawText = response.text || '';
  const data = safeJsonParse(rawText) as CryptoAsset[];
  if (!data) return [];
  
  const sources = extractSources(response);
  return data.map(item => ({ ...item, sources }));
};

export const getHistoricalIndicators = async (month: string, year: string): Promise<HistoricalData | null> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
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

  const rawText = response.text || '';
  const data = safeJsonParse(rawText) as HistoricalData;
  if (!data) return null;

  // Extract sources as per requirement for all search grounded tools
  const sources = extractSources(response);
  return { ...data, sources };
};
