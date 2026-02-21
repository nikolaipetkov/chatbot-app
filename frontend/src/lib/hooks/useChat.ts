'use client'

import { useState, useCallback } from 'react'
import { chatbotApi } from '@/lib/api/chatbot'
import { ChatMessage } from '@/types/chatbot'

export function useChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const sendMessage = useCallback(
    async (userText: string) => {
      if (!userText.trim() || isLoading) return

      const userMessage: ChatMessage = {
        id: `${Date.now()}-user`,
        role: 'user',
        content: userText.trim(),
        timestamp: new Date(),
      }

      // Capture current messages for history before updating state
      setMessages((prev) => {
        const next = [...prev, userMessage]

        // Kick off the API call inside the state updater so we capture the
        // correct history snapshot. We cannot do async here, so we schedule it.
        return next
      })

      setIsLoading(true)
      setError(null)

      // Build history from messages state before the user message was appended.
      // We use a ref-free approach: the history passed to the server excludes
      // the current user message (already appended by the server as `message`).
      const history = messages.map(({ role, content }) => ({ role, content }))

      try {
        const response = await chatbotApi.sendMessage({
          message: userText.trim(),
          history,
        })

        const assistantMessage: ChatMessage = {
          id: `${Date.now()}-assistant`,
          role: 'assistant',
          content: response.reply,
          toolsUsed: response.toolsUsed,
          timestamp: new Date(),
        }

        setMessages((prev) => [...prev, assistantMessage])
      } catch {
        setError('Failed to get a response. Please check your connection and try again.')
      } finally {
        setIsLoading(false)
      }
    },
    [messages, isLoading],
  )

  const clearHistory = useCallback(() => {
    setMessages([])
    setError(null)
  }, [])

  return { messages, isLoading, error, sendMessage, clearHistory }
}
