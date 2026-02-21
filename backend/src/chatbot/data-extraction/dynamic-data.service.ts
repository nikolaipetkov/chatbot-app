import { Injectable } from '@nestjs/common';

export interface VacationStatus {
  employeeId: string;
  name: string;
  vacationDaysTotal: number;
  vacationDaysUsed: number;
  vacationDaysRemaining: number;
}

export interface EmployeeInfo {
  employeeId: string;
  name: string;
  department: string;
  startDate: string;
  manager: string;
  yearsAtCompany: number;
}

/**
 * Simulates an external HR data source.
 *
 * Design decision: This service uses in-memory hardcoded data to keep the demo
 * self-contained. In a real system, each method would be async and call an
 * HR REST API (e.g. Workday, BambooHR) or query a database. The interface is
 * already async-compatible — swapping the implementation requires no changes
 * to ChatService.
 */
@Injectable()
export class DynamicDataService {
  private readonly vacationData: Record<string, VacationStatus> = {
    'emp-001': {
      employeeId: 'emp-001',
      name: 'Alice Johnson',
      vacationDaysTotal: 20,
      vacationDaysUsed: 7,
      vacationDaysRemaining: 13,
    },
    'emp-002': {
      employeeId: 'emp-002',
      name: 'Bob Smith',
      vacationDaysTotal: 15,
      vacationDaysUsed: 15,
      vacationDaysRemaining: 0,
    },
    'emp-003': {
      employeeId: 'emp-003',
      name: 'Carol White',
      vacationDaysTotal: 25,
      vacationDaysUsed: 3,
      vacationDaysRemaining: 22,
    },
  };

  private readonly employeeData: Record<string, EmployeeInfo> = {
    'emp-001': {
      employeeId: 'emp-001',
      name: 'Alice Johnson',
      department: 'Engineering',
      startDate: '2022-03-01',
      manager: 'Carol White',
      yearsAtCompany: 2,
    },
    'emp-002': {
      employeeId: 'emp-002',
      name: 'Bob Smith',
      department: 'Marketing',
      startDate: '2021-07-15',
      manager: 'Dan Brown',
      yearsAtCompany: 3,
    },
    'emp-003': {
      employeeId: 'emp-003',
      name: 'Carol White',
      department: 'Engineering',
      startDate: '2019-01-10',
      manager: 'Eve Davis',
      yearsAtCompany: 5,
    },
  };

  getVacationDays(employeeId: string): VacationStatus | null {
    return this.vacationData[employeeId] ?? null;
  }

  getEmployeeInfo(employeeId: string): EmployeeInfo | null {
    return this.employeeData[employeeId] ?? null;
  }
}
