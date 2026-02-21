'use client'

import { useChat } from '@/lib/hooks/useChat'
import { ChatWindow } from '@/components/chatbot/ChatWindow'
import { ChatInput } from '@/components/chatbot/ChatInput'
import { Button } from '@/components/ui/Button'

export default function ChatbotPage() {
  const { messages, isLoading, error, sendMessage, clearHistory } = useChat()

  return (
    <div className="flex h-screen flex-col bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between shrink-0">
        <div>
          <h1 className="text-xl font-bold text-gray-900">HR Assistant</h1>
          <p className="text-xs text-gray-400 mt-0.5">
            Powered by LLM · Ask about policies, PTO, and more
          </p>
        </div>
        {messages.length > 0 && (
          <Button variant="ghost" size="sm" onClick={clearHistory}>
            Clear chat
          </Button>
        )}
      </header>

      {/* Message area */}
      <ChatWindow messages={messages} isLoading={isLoading} onSuggestionClick={sendMessage} />

      {/* Error banner */}
      {error && (
        <div className="mx-4 mb-2 rounded-lg bg-red-50 border border-red-200 px-4 py-2 text-sm text-red-700 shrink-0">
          {error}
        </div>
      )}

      {/* Input */}
      <div className="shrink-0">
        <ChatInput onSend={sendMessage} isLoading={isLoading} />
      </div>
    </div>
  )
}
