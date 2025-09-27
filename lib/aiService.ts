import { sanitizeHtml } from './sanitize';

interface AIResponse {
  success: boolean;
  summary?: string;
  error?: string;
}

// Google Gemini integration
async function generateSummaryWithGemini(title: string, description?: string): Promise<AIResponse> {
  const apiKey = process.env.GOOGLE_AI_API_KEY;

  if (!apiKey) {
    return {
      success: false,
      error: 'GOOGLE_AI_API_KEY not configured',
    };
  }

  try {
    const content = `${title}${description ? '\n\n' + description : ''}`;

    // Truncate content if too long (Gemini has token limits)
    const maxLength = 2000;
    const truncatedContent = content.length > maxLength ? content.substring(0, maxLength) + '...' : content;

    const prompt = `Eres un experto en fútbol argentino, especialmente en River Plate. 
    
Analiza esta noticia y genera un resumen conciso de 2-3 oraciones en español que:
1. Capture los puntos clave del evento o situación
2. Use un tono informativo pero accesible
3. Mantenga la fidelidad a la información original
4. Evite especulaciones o información no confirmada

Noticia: "${truncatedContent}"

Resumen:`;

    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: prompt,
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.3,
          maxOutputTokens: 150,
          topP: 0.8,
          topK: 10,
        },
        safetySettings: [
          {
            category: 'HARM_CATEGORY_HARASSMENT',
            threshold: 'BLOCK_MEDIUM_AND_ABOVE',
          },
          {
            category: 'HARM_CATEGORY_HATE_SPEECH',
            threshold: 'BLOCK_MEDIUM_AND_ABOVE',
          },
          {
            category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT',
            threshold: 'BLOCK_MEDIUM_AND_ABOVE',
          },
          {
            category: 'HARM_CATEGORY_DANGEROUS_CONTENT',
            threshold: 'BLOCK_MEDIUM_AND_ABOVE',
          },
        ],
      }),
      signal: AbortSignal.timeout(30000), // 30 second timeout
    });

    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(`Gemini API error: ${response.status} - ${errorData}`);
    }

    const data = await response.json();

    if (!data.candidates || data.candidates.length === 0) {
      throw new Error('No response from Gemini API');
    }

    const summary = data.candidates[0].content.parts[0].text;

    return {
      success: true,
      summary: sanitizeHtml(summary.trim()),
    };
  } catch (error) {
    console.error('Gemini API error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// OpenAI integration (fallback)
async function generateSummaryWithOpenAI(title: string, description?: string): Promise<AIResponse> {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    return {
      success: false,
      error: 'OPENAI_API_KEY not configured',
    };
  }

  try {
    const content = `${title}${description ? '\n\n' + description : ''}`;

    const prompt = `Eres un experto en fútbol argentino, especialmente en River Plate. 

Analiza esta noticia y genera un resumen conciso de 2-3 oraciones en español que capture los puntos clave del evento o situación.

Noticia: "${content}"

Resumen:`;

    const response = await fetch('https://api.openai.com/v1beta/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: 'Eres un experto en fútbol argentino que genera resúmenes concisos y precisos de noticias deportivas.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        max_tokens: 150,
        temperature: 0.3,
        timeout: 30000,
      }),
      signal: AbortSignal.timeout(30000),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(`OpenAI API error: ${response.status} - ${errorData.error?.message || 'Unknown error'}`);
    }

    const data = await response.json();
    const summary = data.choices[0].message.content;

    return {
      success: true,
      summary: sanitizeHtml(summary.trim()),
    };
  } catch (error) {
    console.error('OpenAI API error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// Main AI summary function with fallback
export async function generateAISummary(title: string, description?: string): Promise<string> {
  // Try Gemini first (preferred)
  if (process.env.GOOGLE_AI_API_KEY) {
    console.log('Using Gemini for AI summary');
    const geminiResult = await generateSummaryWithGemini(title, description);

    if (geminiResult.success && geminiResult.summary) {
      return geminiResult.summary;
    }

    console.warn('Gemini failed, trying OpenAI fallback:', geminiResult.error);
  }

  // Fallback to OpenAI
  if (process.env.OPENAI_API_KEY) {
    console.log('Using OpenAI for AI summary');
    const openaiResult = await generateSummaryWithOpenAI(title, description);

    if (openaiResult.success && openaiResult.summary) {
      return openaiResult.summary;
    }

    console.warn('OpenAI also failed:', openaiResult.error);
  }

  // Final fallback to mock summary
  console.log('Using mock AI summary (no API keys configured)');
  const content = description || title;
  const words = content.split(' ').slice(0, 20).join(' ');
  return sanitizeHtml(`${words}... [Resumen generado por IA - Mock]`);
}

// Generate embeddings for semantic grouping (future use)
export async function generateEmbedding(text: string): Promise<number[] | null> {
  const apiKey = process.env.GOOGLE_AI_API_KEY_EMBEDDINGS || process.env.GOOGLE_AI_API_KEY;

  if (!apiKey) {
    console.log('No embedding API key configured');
    return null;
  }

  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/text-embedding-004:embedContent?key=${apiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        content: {
          parts: [
            {
              text: text,
            },
          ],
        },
      }),
      signal: AbortSignal.timeout(30000),
    });

    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(`Gemini Embeddings API error: ${response.status} - ${errorData}`);
    }

    const data = await response.json();

    if (!data.embedding || !data.embedding.values) {
      throw new Error('No embedding values in response');
    }

    return data.embedding.values;
  } catch (error) {
    console.error('Error generating embedding:', error);
    return null;
  }
}

// Generate ephemeris detail content
export async function generateEphemerisDetail(title: string, eventDate: string): Promise<string> {
  const prompt = `Eres un historiador experto en fútbol argentino. 

Genera un contenido detallado y emocionante sobre este evento histórico de River Plate:

Título: "${title}"
Fecha: ${eventDate}

El contenido debe incluir:
1. Contexto histórico del momento
2. Detalles importantes del evento
3. Formaciones o datos relevantes si aplica
4. Datos curiosos o anécdotas
5. Importancia del evento en la historia del club

Escribe en un tono apasionado pero informativo, como si fueras un hincha experto contando la historia a otro hincha.`;

  // Try Gemini first
  if (process.env.GOOGLE_AI_API_KEY) {
    try {
      const apiKey = process.env.GOOGLE_AI_API_KEY;

      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: prompt,
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 500,
            topP: 0.9,
            topK: 20,
          },
        }),
        signal: AbortSignal.timeout(30000),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.candidates && data.candidates.length > 0) {
          const content = data.candidates[0].content.parts[0].text;
          return sanitizeHtml(content.trim());
        }
      }
    } catch (error) {
      console.error('Error generating ephemeris detail with Gemini:', error);
    }
  }

  // Fallback to mock content
  return sanitizeHtml(`
    <p>Este es un evento histórico muy importante para River Plate. El ${eventDate} fue una fecha que marcó la historia del club de manera especial.</p>
    
    <p>${title} representa uno de los momentos más significativos en la trayectoria millonaria, consolidando la grandeza del club en el fútbol argentino y sudamericano.</p>
    
    <p>Este día quedará para siempre en la memoria de todos los hinchas de River Plate como un momento de gloria y orgullo.</p>
  `);
}
