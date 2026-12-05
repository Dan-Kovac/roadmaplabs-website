// Settings for the live chat. Change the numbers here; secrets come from Vercel environment variables.
export const CHAT = {
  model: 'claude-opus-5-5',
  effort: 'low' as const,
  // A chat answer is short; this also caps what one answer can cost.
  maxTokens: 3000,
  // Questions one visitor can ask per day (Melbourne time). Enough for a proper conversation.
  dailyQuestions: 500,
  // How many earlier turns are sent with each question.
  historyTurns: 10,
  maxQuestionChars: 1000,
  // Monthly AI spend in US dollars (the Anthropic bill). At the alert level Dan gets one email a month.
  monthlyCapUsd: 100,
  alertUsd: 80,
  // Opus 5.5 prices per million tokens, US dollars. Check these if the model changes.
  price: { input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5 },
};

export const LINES = {
  off: "The chat's off for now. Book a free 30-minute chat, or email us at dan@roadmaplabs.com.au.",
  limit: "Hey, you've reached your session limit here today. But if you'd like to get real advice that's unlimited in person, book a meeting with Dan.",
  failed: "That didn't send. Check your connection and try again.",
  consent:
    "We're just going to be using your data internally. We're not selling your data on, especially the data related to your business or any information shared in this chat. This is purely so we've got an early understanding of your business, and we can go from there.",
};

export const env = (k: string) => (import.meta.env[k] as string | undefined) ?? process.env[k];
