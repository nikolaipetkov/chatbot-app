import { Injectable, Logger } from '@nestjs/common';
import { DynamicDataService } from '../data-extraction/dynamic-data.service';
import { DocumentService } from '../data-extraction/document.service';
import { ChatResponseDto } from '../dto/chat-response.dto';

/**
 * Regex-based intent fallback used when the Anthropic SDK is unavailable.
 *
 * Covers the same two intents exposed as Claude tools:
 *   - vacation / PTO queries   → get_vacation_days
 *   - employee info queries    → get_employee_info
 *
 * For all other queries, falls back to TF-IDF document retrieval so
 * knowledge-base questions (e.g. remote work policy) still get a useful answer.
 *
 * Employee ID is extracted with a simple pattern (emp-NNN or empNNN).
 * If no ID is found the service asks the user to supply one.
 */
@Injectable()
export class IntentFallbackService {
  private readonly logger = new Logger(IntentFallbackService.name);

  // Matches "emp-001", "emp001", "EMP-042", etc.
  private static readonly EMPLOYEE_ID_RE =
    /\bemp[-]?\d{3,}\b/i;

  // Signals a vacation / PTO / time-off intent.
  private static readonly VACATION_RE =
    /\b(vacation|pto|time[- ]off|leave|holiday|days? (left|remaining|balance|used)|off days?)\b/i;

  // Signals an employee-info intent (manager, department, start date …).
  private static readonly EMPLOYEE_INFO_RE =
    /\b(manager|department|team|start date|hire date|tenure|who (do )?i report|employee (info|details|record))\b/i;

  constructor(
    private readonly dynamicDataService: DynamicDataService,
    private readonly documentService: DocumentService,
  ) {}

  handle(message: string): ChatResponseDto {
    this.logger.warn(
      'Anthropic SDK unavailable — handling request via regex fallback',
    );

    const employeeId = IntentFallbackService.EMPLOYEE_ID_RE.exec(message)?.[0]
      ?.toLowerCase()
      .replace('emp', 'emp-')   // normalise "emp001" → "emp-001"
      .replace('--', '-');      // guard against "emp--001" if already had dash

    if (IntentFallbackService.VACATION_RE.test(message)) {
      return this.handleVacation(employeeId);
    }

    if (IntentFallbackService.EMPLOYEE_INFO_RE.test(message)) {
      return this.handleEmployeeInfo(employeeId);
    }

    return this.genericFallback(message);
  }

  private handleVacation(employeeId?: string): ChatResponseDto {
    if (!employeeId) {
      return {
        reply:
          "I'd be happy to check your vacation balance, but I need your employee ID (e.g. emp-001). " +
          'Could you please provide it?',
        toolsUsed: ['fallback:get_vacation_days'],
      };
    }

    const data = this.dynamicDataService.getVacationDays(employeeId);

    if (!data) {
      return {
        reply: `I couldn't find vacation data for employee ID **${employeeId}**. Please verify the ID or contact HR at hr@company.com.`,
        toolsUsed: ['fallback:get_vacation_days'],
      };
    }

    return {
      reply:
        `Here is the vacation summary for **${employeeId}**:\n` +
        `- **Total days**: ${data.vacationDaysTotal}\n` +
        `- **Used**: ${data.vacationDaysUsed}\n` +
        `- **Remaining**: ${data.vacationDaysRemaining}\n\n` +
        '_Note: AI assistant is temporarily unavailable; data retrieved directly._',
      toolsUsed: ['fallback:get_vacation_days'],
    };
  }

  private handleEmployeeInfo(employeeId?: string): ChatResponseDto {
    if (!employeeId) {
      return {
        reply:
          "I can look up your employee details, but I need your employee ID (e.g. emp-001). " +
          'Could you please provide it?',
        toolsUsed: ['fallback:get_employee_info'],
      };
    }

    const data = this.dynamicDataService.getEmployeeInfo(employeeId);

    if (!data) {
      return {
        reply: `I couldn't find information for employee ID **${employeeId}**. Please verify the ID or contact HR at hr@company.com.`,
        toolsUsed: ['fallback:get_employee_info'],
      };
    }

    return {
      reply:
        `Here is the information for **${data.name}** (${employeeId}):\n` +
        `- **Department**: ${data.department}\n` +
        `- **Manager**: ${data.manager}\n` +
        `- **Start date**: ${data.startDate}\n\n` +
        '_Note: AI assistant is temporarily unavailable; data retrieved directly._',
      toolsUsed: ['fallback:get_employee_info'],
    };
  }

  private genericFallback(message: string): ChatResponseDto {
    const context = this.documentService.getRelevantContext(message);

    if (context.trim()) {
      return {
        reply:
          '_Note: AI assistant is temporarily unavailable; answer retrieved directly from the knowledge base._\n\n' +
          context,
      };
    }

    return {
      reply:
        "I'm sorry, the AI assistant is temporarily unavailable. " +
        'For HR questions please contact us at **hr@company.com** or check the employee handbook. ' +
        'I can still help with vacation balances and employee lookups if you provide your employee ID.',
    };
  }
}