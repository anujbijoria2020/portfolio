export const CHATBOT_API_URL = (
  process.env.CHATBOT_API_URL ||
  process.env.NEXT_PUBLIC_CHATBOT_API_URL ||
  "https://personalchatbot-fwt1.onrender.com"
).replace(/\/+$/, "");

export const CHATBOT_PROXY_ENDPOINT = "/api/chat";

export const CHATBOT_MAX_MESSAGE_LENGTH = 2000;

export const CHATBOT_WELCOME_MESSAGE =
  "Hey! I'm Anuj's AI assistant. Ask me anything about his skills, projects, experience, education, or background.";

export const CHATBOT_SUGGESTED_QUESTIONS = [
  "Tell me about Anuj.",
  "What projects has he built?",
  "What technologies does he know?",
  "Does he have internship experience?",
  "What is his educational background?",
] as const;

