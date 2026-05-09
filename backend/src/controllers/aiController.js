const AIChatHistory = require('../models/AIChatHistory');

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';

const systemPrompt = `You are GraamShiksha AI, an intelligent educational assistant for rural college students. You help with:
- Explaining academic concepts simply
- Summarizing lecture notes
- Solving doubts across subjects
- Generating quiz questions
- Providing study tips
Keep answers concise, clear, and suitable for students with limited internet. Use simple language.`;

const MODELS_TO_TRY = [
  'google/gemma-4-26b-a4b-it:free',
  'qwen/qwen3-coder:free',
  'openai/gpt-oss-120b:free',
  'liquid/lfm-2.5-1.2b-instruct:free',
  'meta-llama/llama-3.2-3b-instruct:free'
];

async function fetchFromOpenRouter(messages, apiKey) {
  let lastError = null;
  
  for (const model of MODELS_TO_TRY) {
    try {
      const response = await fetch(OPENROUTER_URL, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": "http://localhost:3000",
          "X-Title": "My AI App"
        },
        body: JSON.stringify({
          model: model,
          messages: messages
        }),
        signal: AbortSignal.timeout(8000)
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error?.message || `API error for model ${model}`);
      }
      
      if (data.choices && data.choices[0] && data.choices[0].message) {
        return data.choices[0].message.content;
      } else {
        throw new Error(`Invalid response format from model ${model}`);
      }
    } catch (error) {
      console.error(`Model ${model} failed:`, error.message);
      lastError = error;
      // continue to next model
    }
  }
  
  throw new Error(`All fallback models failed. Last error: ${lastError?.message}`);
}

const chatWithAI = async (req, res) => {
  try {
    const { message, topic, courseId } = req.body;

    let chatHistory = await AIChatHistory.findOne({ user: req.user.id, topic: topic || 'General' });
    if (!chatHistory) {
      chatHistory = await AIChatHistory.create({
        user: req.user.id, topic: topic || 'General', course: courseId,
        messages: [{ role: 'system', content: systemPrompt }],
      });
    }

    chatHistory.messages.push({ role: 'user', content: message });

    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey || apiKey.trim() === '' || apiKey === 'your_openrouter_api_key') {
      return res.status(401).json({ 
        success: false, 
        message: 'OPENROUTER_API_KEY is not configured in the backend environment variables.' 
      });
    }

    try {
      const messagesPayload = chatHistory.messages.slice(-10).map(m => ({ role: m.role, content: m.content }));
      const aiReply = await fetchFromOpenRouter(messagesPayload, apiKey);
      
      chatHistory.messages.push({ role: 'assistant', content: aiReply });
      await chatHistory.save();

      res.json({ success: true, reply: aiReply, chatId: chatHistory._id });
    } catch (apiError) {
      console.error('OpenRouter fallback fetch error:', apiError);
      return res.status(502).json({ success: false, message: apiError.message });
    }

  } catch (error) {
    console.error('AI chat error:', error);
    res.status(500).json({ success: false, message: 'Internal AI service error' });
  }
};

const summarize = async (req, res) => {
  try {
    const { text } = req.body;
    const apiKey = process.env.OPENROUTER_API_KEY;

    if (!apiKey || apiKey.trim() === '' || apiKey === 'your_openrouter_api_key') {
      return res.status(401).json({ 
        success: false, 
        message: 'OPENROUTER_API_KEY is not configured in the backend environment variables.' 
      });
    }

    try {
      const messagesPayload = [
        { role: 'system', content: 'Summarize the following lecture content concisely for a student. Use bullet points.' },
        { role: 'user', content: text },
      ];
      
      const summary = await fetchFromOpenRouter(messagesPayload, apiKey);
      res.json({ success: true, summary });
    } catch (apiError) {
      console.error('Summarize fallback fetch error:', apiError);
      return res.status(502).json({ success: false, message: apiError.message });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: 'Internal Summarization error' });
  }
};

const getChatHistory = async (req, res) => {
  try {
    const histories = await AIChatHistory.find({ user: req.user.id }).sort('-updatedAt').select('topic updatedAt');
    res.json({ success: true, histories });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching history' });
  }
};

module.exports = { chatWithAI, summarize, getChatHistory };
