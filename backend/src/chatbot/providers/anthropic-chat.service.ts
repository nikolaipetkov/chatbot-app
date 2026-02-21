import { Injectable, Logger } from "@nestjs/common";
import Anthropic from "@anthropic-ai/sdk";
import { ConfigService } from "@nestjs/config";
import { DocumentService } from "../data-extraction/document.service";
import { DynamicDataService } from "../data-extraction/dynamic-data.service";
import { ChatMessageDto } from "../dto/chat-message.dto";
import { ChatResponseDto } from "../dto/chat-response.dto";
import { IChatAdapter } from "../interfaces/chatbot.interfaces";

/**
 * Tool definitions sent to Claude on every request.
 *
 * Design decision: Claude's native tool use acts as the intent router.
 * The tool descriptions tell Claude when to call external services.
 * No separate intent classifier or regex matching is needed — the LLM
 * decides based on the user's message and tool descriptions.
 *
 * This makes the routing logic readable and easy to extend:
 * adding a new external data source = adding a new tool definition here
 * and a corresponding case in executeTool().
 */
const TOOLS: Anthropic.Tool[] = [
  {
    name: "get_vacation_days",
    description:
      "Get the current vacation days balance for a specific employee. " +
      "Use this when the user asks about remaining PTO, vacation days left, time-off balance, " +
      "or how many vacation days they or another employee have used or have remaining.",
    input_schema: {
      type: "object" as const,
      properties: {
        employee_id: {
          type: "string",
          description:
            'The employee ID to look up, e.g. "emp-001". ' +
            "If the user does not provide their employee ID, ask them for it.",
        },
      },
      required: ["employee_id"],
    },
  },
  {
    name: "get_employee_info",
    description:
      "Get general information about an employee including their department, manager, and start date. " +
      "Use this when the user asks who their manager is, what department they are in, " +
      "their start date, or other personal employment details.",
    input_schema: {
      type: "object" as const,
      properties: {
        employee_id: {
          type: "string",
          description:
            'The employee ID to look up, e.g. "emp-001". ' +
            "If the user does not provide their employee ID, ask them for it.",
        },
      },
      required: ["employee_id"],
    },
  },
];

@Injectable()
export class AnthropicChatService implements IChatAdapter {
  private readonly logger = new Logger(AnthropicChatService.name);
  private readonly anthropic: Anthropic;

  constructor(
    private readonly configService: ConfigService,
    private readonly documentService: DocumentService,
    private readonly dynamicDataService: DynamicDataService,
  ) {
    this.anthropic = new Anthropic({
      apiKey: this.configService.get<string>("ANTHROPIC_API_KEY"),
    });
  }

  async chat(
    dto: ChatMessageDto,
  ): Promise<ChatResponseDto> {
    // Retrieve only the most relevant knowledge base chunks for this query.
    // Design decision: TF-IDF retrieval scopes Claude's context to relevant
    // content rather than injecting all documents every time.
    const relevantContext = this.documentService.getRelevantContext(
      dto.message,
    );

    const systemPrompt = [
      "You are a helpful HR assistant chatbot for a tech company.",
      "Answer questions about company policies, employee handbook, PTO, and onboarding.",
      "For dynamic data like vacation day balances or personal employee details, use the provided tools.",
      "If the user asks for their employee ID and you do not know it, ask them to provide it.",
      "If you cannot find the answer in the documents or tools, say so clearly and suggest contacting HR at hr@company.com.",
      "Be concise and friendly.",
      "",
      "=== RELEVANT KNOWLEDGE BASE CONTENT ===",
      relevantContext,
    ].join("\n");

    // Build the full message list: conversation history + current user message.
    // Design decision: history is owned by the frontend and sent with each request.
    // The server is fully stateless — no session store needed.
    const messages: Anthropic.MessageParam[] = [
      ...(dto.history ?? []).map((h) => ({
        role: h.role as "user" | "assistant",
        content: h.content,
      })),
      { role: "user", content: dto.message },
    ];

    const toolsUsed: string[] = [];

    // Agentic tool-use loop.
    // Claude may call tools zero or more times before producing a final text reply.
    // Each iteration appends the tool results and calls the API again.
    while (true) {
      const response = await this.anthropic.messages.create({
        model: "claude-sonnet-4-6",
        max_tokens: 1024,
        system: systemPrompt,
        tools: TOOLS,
        messages,
      });

      this.logger.debug(`stop_reason: ${response.stop_reason}`);

      if (response.stop_reason === "end_turn") {
        const textBlock = response.content.find((b) => b.type === "text");
        return {
          reply: textBlock?.text ?? "",
          toolsUsed: toolsUsed.length > 0 ? toolsUsed : undefined,
        };
      }

      if (response.stop_reason === "tool_use") {
        // Append Claude's assistant turn (which contains tool_use blocks) to message history.
        messages.push({ role: "assistant", content: response.content });

        const toolResults: Anthropic.ToolResultBlockParam[] = [];

        for (const block of response.content) {
          if (block.type !== "tool_use") continue;

          toolsUsed.push(block.name);
          this.logger.log(
            `Tool invoked: ${block.name} | input: ${JSON.stringify(block.input)}`,
          );

          const result = this.executeTool(
            block.name,
            block.input as Record<string, string>,
          );

          toolResults.push({
            type: "tool_result",
            tool_use_id: block.id,
            content: JSON.stringify(result),
          });
        }

        // Append tool results as a user message — required by Anthropic API spec.
        // The loop then continues; Claude will incorporate results in its next reply.
        messages.push({ role: "user", content: toolResults });
        continue;
      }

      // Unexpected stop reason (e.g. max_tokens) — return what we have.
      this.logger.warn(`Unexpected stop_reason: ${response.stop_reason}`);
      const textBlock = response.content.find((b) => b.type === "text");
      return {
        reply: textBlock?.text ?? "I was unable to complete the response.",
        toolsUsed: toolsUsed.length > 0 ? toolsUsed : undefined,
      };
    }
  }

  private executeTool(name: string, input: Record<string, string>): unknown {
    switch (name) {
      case "get_vacation_days": {
        const result = this.dynamicDataService.getVacationDays(
          input.employee_id,
        );
        return (
          result ?? {
            error: `No data found for employee ID: ${input.employee_id}`,
          }
        );
      }
      case "get_employee_info": {
        const result = this.dynamicDataService.getEmployeeInfo(
          input.employee_id,
        );
        return (
          result ?? {
            error: `No data found for employee ID: ${input.employee_id}`,
          }
        );
      }
      default:
        return { error: `Unknown tool: ${name}` };
    }
  }
}
