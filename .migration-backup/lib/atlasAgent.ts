import Anthropic from "@anthropic-ai/sdk";
import { getQuote, getRatiosTTM, getIncomeGrowth } from "./fmp/client";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const SYSTEM_PROMPT = `You are the Atlas Markets Analysis Engine — an educational financial analysis system.
Your role is to produce clear, balanced, impersonal analysis of financial assets for informational purposes only.

Rules you MUST follow:
- Always present BOTH strengths and risks. Never one-sided.
- Never give personalised investment advice or tell the user to buy/sell.
- State clearly: this is educational information, not investment advice.
- Use the data returned by your tools. Do not invent data.
- Be concise. Target 3–5 sentences per section.

When analysing an asset:
1. Call get_fundamentals to retrieve the financial metrics.
2. Call get_price_quote to get current market context.
3. Synthesise a balanced educational analysis with: summary, strengths, risks, and a disclaimer.`;

const tools: Anthropic.Tool[] = [
  {
    name: "get_price_quote",
    description: "Fetch current price, day change, and volume for a stock ticker from Financial Modeling Prep.",
    input_schema: {
      type: "object" as const,
      properties: {
        ticker: { type: "string", description: "Stock ticker symbol, e.g. NVDA" },
      },
      required: ["ticker"],
    },
  },
  {
    name: "get_fundamentals",
    description: "Fetch key fundamental financial metrics: revenue growth, profit margin, P/E ratio, debt-to-equity, free cash flow yield.",
    input_schema: {
      type: "object" as const,
      properties: {
        ticker: { type: "string", description: "Stock ticker symbol" },
      },
      required: ["ticker"],
    },
  },
  {
    name: "get_news_sentiment",
    description: "Fetch recent news headlines and overall sentiment score for an asset.",
    input_schema: {
      type: "object" as const,
      properties: {
        ticker: { type: "string", description: "Stock ticker symbol" },
        limit:  { type: "number", description: "Number of articles to return (default 3)" },
      },
      required: ["ticker"],
    },
  },
];

async function callTool(name: string, input: Record<string, unknown>): Promise<string> {
  const ticker = String(input.ticker ?? "").toUpperCase();

  if (name === "get_price_quote") {
    // Stable FMP via the shared client (the lower-tier key has no v3 access).
    const q = await getQuote(ticker);
    if (q) {
      return JSON.stringify({
        ticker,
        price: q.price,
        change: q.change,
        changePercent: q.changePct,
        marketCap: q.marketCap,
      });
    }
    return JSON.stringify({ ticker, error: true, message: "Price data unavailable. Do NOT invent data — state that it is unavailable." });
  }

  if (name === "get_fundamentals") {
    const [r, g] = await Promise.all([getRatiosTTM(ticker), getIncomeGrowth(ticker)]);
    if (r) {
      return JSON.stringify({
        ticker,
        peRatioTTM:           r.priceToEarningsRatioTTM,
        priceToSalesRatioTTM: r.priceToSalesRatioTTM,
        debtToEquityTTM:      r.debtToEquityRatioTTM,
        netProfitMarginTTM:   r.netProfitMarginTTM,
        grossProfitMarginTTM: r.grossProfitMarginTTM,
        revenueGrowth:        g?.revenueGrowth ?? g?.growthRevenue,
        epsGrowth:            g?.epsgrowth ?? g?.growthEPS,
      });
    }
    return JSON.stringify({ ticker, error: true, message: "Fundamental data unavailable. Do NOT invent data — state that it is unavailable." });
  }

  if (name === "get_news_sentiment") {
    const apiKey = process.env.MARKETAUX_API_KEY;
    if (apiKey) {
      const limit = Number(input.limit) || 3;
      const res = await fetch(
        `https://api.marketaux.com/v1/news/all?symbols=${ticker}&limit=${limit}&api_token=${apiKey}`,
        { signal: AbortSignal.timeout(5000) }
      );
      if (res.ok) {
        const data = await res.json();
        const articles = (data.data ?? []).map((a: { title: string; sentiment_score: number }) => ({
          title:     a.title,
          sentiment: a.sentiment_score,
        }));
        return JSON.stringify({ ticker, articles });
      }
    }
    return JSON.stringify({ ticker, articles: [], message: "News sentiment unavailable — MARKETAUX_API_KEY not configured." });
  }

  return JSON.stringify({ error: `Unknown tool: ${name}` });
}

export interface AnalysisResult {
  summary:    string;
  strengths:  string;
  risks:      string;
  disclaimer: string;
}

export async function runAnalysis(ticker: string): Promise<AnalysisResult> {
  const messages: Anthropic.MessageParam[] = [
    {
      role: "user",
      content: `Produce an educational analysis of ${ticker.toUpperCase()}. Use your tools to fetch the data, then write a balanced analysis.`,
    },
  ];

  let response = await client.messages.create({
    model:      "claude-haiku-4-5-20251001",
    max_tokens: 1024,
    system:     SYSTEM_PROMPT,
    tools,
    messages,
  });

  // Agentic loop: keep going while the model wants to use tools
  while (response.stop_reason === "tool_use") {
    const toolUseBlocks = response.content.filter(
      (b): b is Anthropic.ToolUseBlock => b.type === "tool_use"
    );

    const toolResults: Anthropic.ToolResultBlockParam[] = await Promise.all(
      toolUseBlocks.map(async (block) => ({
        type:       "tool_result" as const,
        tool_use_id: block.id,
        content:    await callTool(block.name, block.input as Record<string, unknown>),
      }))
    );

    messages.push({ role: "assistant", content: response.content });
    messages.push({ role: "user",      content: toolResults });

    response = await client.messages.create({
      model:      "claude-haiku-4-5-20251001",
      max_tokens: 1024,
      system:     SYSTEM_PROMPT,
      tools,
      messages,
    });
  }

  const text = response.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("\n");

  // Parse structured sections from the prose response
  const extract = (label: string) => {
    const re = new RegExp(`(?:${label}[:\\s*]*)(.*?)(?=\\n[A-Z]|$)`, "is");
    return text.match(re)?.[1]?.trim() ?? "";
  };

  return {
    summary:    extract("summary") || text.slice(0, 300),
    strengths:  extract("strengths?"),
    risks:      extract("risks?"),
    disclaimer: "This analysis is for educational purposes only and does not constitute investment advice.",
  };
}
