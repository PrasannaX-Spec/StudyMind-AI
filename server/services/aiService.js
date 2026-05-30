const Groq = require('groq-sdk');

// Lazy-initialize Groq client
let groq = null;

const getGroqClient = () => {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey || apiKey === 'your_groq_api_key_here') {
    throw new Error('Groq API key is not configured. Please add GROQ_API_KEY in your server/.env file.');
  }
  if (!groq) {
    groq = new Groq({ apiKey });
  }
  return groq;
};

function truncateText(text, maxChars = 3000) {
  if (!text) return '';
  if (text.length <= maxChars) return text;
  return text.substring(0, maxChars) + '\n\n[Content truncated to fit model limits...]';
}

function extractJSON(text) {
  try {
    // Strip markdown code fences if present
    const cleaned = text
      .replace(/```json/gi, '')
      .replace(/```/g, '')
      .trim();

    // Find the first [ or { and last ] or }
    const start = cleaned.search(/[\[{]/);
    const lastBracket = cleaned.lastIndexOf(']');
    const lastBrace = cleaned.lastIndexOf('}');
    const end = Math.max(lastBracket, lastBrace);

    if (start === -1 || end === -1) throw new Error('No JSON found');

    const jsonString = cleaned.substring(start, end + 1);
    return JSON.parse(jsonString);
  } catch (err) {
    throw new Error('Failed to extract JSON from AI response: ' + err.message);
  }
}

async function callAI(prompt) {
  console.log('Calling Allam AI...');
  const client = getGroqClient();
  const safePrompt = truncateText(prompt, 4000);
  const response = await client.chat.completions.create({
    model: 'allam-2-7b',
    messages: [{ role: 'user', content: safePrompt }],
    max_tokens: 2048
  });
  console.log('Allam AI responded');
  return response.choices[0].message.content;
}

module.exports = { callAI, truncateText, extractJSON };
