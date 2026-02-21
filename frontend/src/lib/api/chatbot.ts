import apiClient from './client'
import { ChatRequest, ChatResponse } from '@/types/chatbot'

export const chatbotApi = {
  sendMessage: async (request: ChatRequest): Promise<ChatResponse> => {
    const { data } = await apiClient.post<ChatResponse>(
      '/chatbot/message',
      request,
    )
    return data
  },
}
