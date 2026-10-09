import { apiClient } from './client';
import { ApiResponse, PagedResponse } from '../../types';

export interface AuditLogItem {
  id: number;
  userId?: number;
  userName?: string;
  action: string;
  module: string;
  entityName?: string;
  entityId?: string;
  details?: string;
  ipAddress?: string;
  createdAt: string;
}

export const auditService = {
  async getAuditLogs(params?: {
    module?: string;
    pageNumber?: number;
    pageSize?: number;
  }): Promise<ApiResponse<PagedResponse<AuditLogItem> | AuditLogItem[]>> {
    return apiClient.get<PagedResponse<AuditLogItem> | AuditLogItem[]>('/api/audit-logs', params);
  },
};
