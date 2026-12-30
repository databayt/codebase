export type ChatbotLang = "en" | "ar"

export type ChatbotStrings = {
  title: string
  open: string
  close: string
  newChat: string
  welcome: string
  suggestions: string
  conversation: string
  you: string
  placeholder: string
  send: string
  stop: string
  retry: string
  thinking: string
  stopped: string
  failed: string
  latest: string
}

export const CHATBOT_DICTIONARY: Record<ChatbotLang, ChatbotStrings> = {
  en: {
    title: "Assistant",
    open: "Open the assistant",
    close: "Close",
    newChat: "New chat",
    welcome: "How can I help?",
    suggestions: "Suggested questions",
    conversation: "Conversation",
    you: "You",
    placeholder: "Write a message",
    send: "Send",
    stop: "Stop",
    retry: "Try again",
    thinking: "Thinking…",
    stopped: "Stopped.",
    failed: "The answer did not arrive.",
    latest: "Go to the latest message",
  },
  ar: {
    title: "المساعد",
    open: "افتح المساعد",
    close: "إغلاق",
    newChat: "محادثة جديدة",
    welcome: "كيف أساعدك؟",
    suggestions: "أسئلة مقترحة",
    conversation: "المحادثة",
    you: "أنت",
    placeholder: "اكتب رسالة",
    send: "إرسال",
    stop: "إيقاف",
    retry: "أعد المحاولة",
    thinking: "جارٍ التفكير…",
    stopped: "أُوقف الرد.",
    failed: "لم يصل الرد.",
    latest: "انتقل إلى أحدث رسالة",
  },
}
