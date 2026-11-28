import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import { detectUrgency, generateMockClinicalResponse } from './clinicalEngine.js';
import { buildContextualPrompt } from './clinicalPrompt.js';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 3001);

app.use(cors());
app.use(express.json({ limit: '2mb' }));

function getLlmConfig() {
  const apiKey = process.env.LLM_API_KEY || process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY || '';
  const provider =
    process.env.LLM_PROVIDER ||
    (process.env.GEMINI_API_KEY ? 'gemini' : process.env.OPENAI_API_KEY ? 'openai' : 'none');
  const model =
    process.env.LLM_MODEL ||
    (provider === 'gemini' ? 'gemini-2.5-flash' : provider === 'openai' ? 'gpt-4o-mini' : 'clinical-mock-v1');
  return { apiKey, provider, model, liveAiAvailable: Boolean(apiKey) };
}

app.get('/api/config', (_req, res) => {
  const { provider, model, liveAiAvailable } = getLlmConfig();
  res.json({ liveAiAvailable, provider: liveAiAvailable ? provider : 'mock', model });
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, timestamp: new Date().toISOString() });
});

async function streamOpenAiCompatible({ apiKey, model, systemPrompt, messages, res }) {
  const baseUrl = (process.env.LLM_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      stream: true,
      temperature: 0.3,
      messages: [
        { role: 'system', content: systemPrompt },
        ...messages.map((m) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content || '') })),
      ],
    }),
  });

  if (!response.ok || !response.body) {
    throw new Error(`LLM upstream error: ${response.status}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let fullText = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const chunk = decoder.decode(value, { stream: true });
    for (const line of chunk.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data:') || trimmed === 'data: [DONE]') continue;
      try {
        const json = JSON.parse(trimmed.slice(5).trim());
        const token = json.choices?.[0]?.delta?.content || '';
        if (token) {
          fullText += token;
          res.write(`data: ${JSON.stringify({ token })}\n\n`);
        }
      } catch {
        // Ignore partial SSE JSON lines
      }
    }
  }
  return fullText;
}

async function streamGemini({ apiKey, model, systemPrompt, messages, res }) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:streamGenerateContent?alt=sse&key=${encodeURIComponent(apiKey)}`;

  const contents = messages.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: String(m.content || '') }],
  }));

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents,
      generationConfig: { temperature: 0.3 },
    }),
  });

  if (!response.ok || !response.body) {
    throw new Error(`Gemini upstream error: ${response.status}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let fullText = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const chunk = decoder.decode(value, { stream: true });
    for (const line of chunk.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data:')) continue;
      try {
        const json = JSON.parse(trimmed.slice(5).trim());
        const token = json.candidates?.[0]?.content?.parts?.[0]?.text || '';
        if (token) {
          fullText += token;
          res.write(`data: ${JSON.stringify({ token })}\n\n`);
        }
      } catch {
        // Ignore partial SSE JSON lines
      }
    }
  }
  return fullText;
}

app.post('/api/chat', async (req, res) => {
  const { messages = [], language = 'en', profile, vitals, reportsSummary, bodyRegion, forceMock } = req.body || {};

  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'messages array is required' });
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  const config = getLlmConfig();
  const useLive = config.liveAiAvailable && !forceMock;

  try {
    if (useLive) {
      const systemPrompt = buildContextualPrompt({ language, profile, vitals, reportsSummary, bodyRegion });
      const fullText =
        config.provider === 'gemini'
          ? await streamGemini({ apiKey: config.apiKey, model: config.model, systemPrompt, messages, res })
          : await streamOpenAiCompatible({ apiKey: config.apiKey, model: config.model, systemPrompt, messages, res });

      const urgency = detectUrgency(fullText + ' ' + messages.map((m) => m.content).join(' '));
      res.write(`data: ${JSON.stringify({ done: true, mode: 'live', urgency })}\n\n`);
      return res.end();
    }
  } catch (err) {
    console.error('Live LLM error, falling back to clinical mock:', err.message);
  }

  // Mock / Fallback streaming mode
  const mock = generateMockClinicalResponse({ messages, language, profile, bodyRegion });
  const tokens = mock.text.split(/(\s+)/);
  for (const token of tokens) {
    res.write(`data: ${JSON.stringify({ token })}\n\n`);
    await new Promise((r) => setTimeout(r, 12));
  }
  res.write(`data: ${JSON.stringify({ done: true, mode: 'mock', urgency: mock.urgency })}\n\n`);
  return res.end();
});

function haversineKm(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

app.post('/api/nearby', async (req, res) => {
  const lat = Number(req.body?.lat);
  const lon = Number(req.body?.lon);
  const radius = Math.min(Math.max(Number(req.body?.radiusMeters || 5000), 500), 15000);

  if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    return res.status(400).json({ error: 'Valid latitude and longitude are required.' });
  }

  const query = `
    [out:json][timeout:15];
    (
      node["amenity"~"hospital|clinic|pharmacy"](around:${radius},${lat},${lon});
      way["amenity"~"hospital|clinic|pharmacy"](around:${radius},${lat},${lon});
    );
    out center 40;
  `;

  try {
    const response = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `data=${encodeURIComponent(query)}`,
    });

    if (!response.ok) {
      throw new Error(`Overpass API returned ${response.status}`);
    }

    const data = await response.json();
    const places = (data.elements || [])
      .map((el) => {
        const pLat = el.lat ?? el.center?.lat;
        const pLon = el.lon ?? el.center?.lon;
        if (!Number.isFinite(pLat) || !Number.isFinite(pLon)) return null;
        const tags = el.tags || {};
        const distanceKm = haversineKm(lat, lon, pLat, pLon);
        return {
          id: `${el.type}-${el.id}`,
          name: tags.name || (tags.amenity === 'pharmacy' ? 'Unnamed Pharmacy' : 'Unnamed Medical Facility'),
          type: tags.amenity || 'clinic',
          emergency: tags.emergency === 'yes',
          phone: tags.phone || tags['contact:phone'] || null,
          openingHours: tags.opening_hours || null,
          address: [tags['addr:street'], tags['addr:suburb'], tags['addr:city']].filter(Boolean).join(', ') || null,
          lat: pLat,
          lon: pLon,
          distanceKm: Number(distanceKm.toFixed(2)),
        };
      })
      .filter(Boolean)
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, 25);

    return res.json({
      source: 'OpenStreetMap Overpass API',
      retrievedAt: new Date().toISOString(),
      places,
    });
  } catch (err) {
    return res.status(502).json({
      error: 'Unable to reach OpenStreetMap Overpass API right now.',
      details: err.message,
    });
  }
});

app.listen(PORT, () => {
  console.log(`DocChat clinical proxy running on http://localhost:${PORT}`);
});
