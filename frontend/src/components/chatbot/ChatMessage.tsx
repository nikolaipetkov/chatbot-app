'use client'

import { cn } from '@/lib/utils/cn'
import { ChatMessage as ChatMessageType } from '@/types/chatbot'

interface Props {
  message: ChatMessageType
}

export function ChatMessage({ message }: Props) {
  const isUser = message.role === 'user'

  return (
    <div className={cn('flex', isUser ? 'justify-end' : 'justify-start')}>
      <div
        className={cn(
          'max-w-[75%] rounded-2xl px-4 py-3 text-sm',
          isUser
            ? 'bg-blue-600 text-white'
            : 'bg-white border border-gray-200 text-gray-900 shadow-sm',
        )}
      >
        <p className="whitespace-pre-wrap leading-relaxed">{message.content}</p>
        {message.toolsUsed && message.toolsUsed.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1 border-t border-gray-100 pt-2">
            {message.toolsUsed.map((tool) => (
              <span
                key={tool}
                className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-500"
              >
                ⚡ {tool}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
