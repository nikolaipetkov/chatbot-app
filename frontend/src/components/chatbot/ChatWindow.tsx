'use client'

import { useEffect, useRef } from 'react'
import { ChatMessage as ChatMessageType } from '@/types/chatbot'
import { ChatMessage } from './ChatMessage'
import { Spinner } from '@/components/ui/Spinner'

interface Props {
  messages: ChatMessageType[]
  isLoading: boolean
  onSuggestionClick: (suggestion: string) => void
}

export function ChatWindow({ messages, isLoading, onSuggestionClick }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isLoading])

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-4">
      {messages.length === 0 && !isLoading && (
        <div className="flex flex-col items-center justify-center h-full text-center pt-16">
          <div className="text-4xl mb-4">🤖</div>
          <h2 className="text-lg font-semibold text-gray-700 mb-2">
            How can I help you today?
          </h2>
          <p className="text-sm text-gray-400 max-w-sm">
            Ask me about company policies, your PTO balance, onboarding steps,
            or anything in the employee handbook.
          </p>
          <div className="mt-6 flex flex-wrap gap-2 justify-center">
            {[
              'What is the remote work policy?',
              'How many vacation days does emp-001 have left?',
              'What are the core collaboration hours?',
              'How do I request time off?',
            ].map((suggestion) => (
              <button
                key={suggestion}
                onClick={() => onSuggestionClick(suggestion)}
                className="rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs text-gray-600 hover:border-blue-400 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>
      )}

      {messages.map((msg) => (
        <ChatMessage key={msg.id} message={msg} />
      ))}

      {isLoading && (
        <div className="flex justify-start">
          <div className="bg-white border border-gray-200 rounded-2xl px-4 py-3 shadow-sm">
            <Spinner size="sm" />
          </div>
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  )
}
