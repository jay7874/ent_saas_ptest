export interface UserPayload {
  userId: string;
  email: string;
}

export interface OrgMembership {
  id: string;
  organization_id: string;
  user_id: string;
  role: 'ADMIN' | 'MEMBER';
  joined_at: Date;
  org_name?: string;
  monthly_quota?: number;
  current_usage?: number;
  api_key?: string;
  quota_reset_at?: Date;
  Organization?: {
    name: string;
    monthly_quota: number;
    current_usage: number;
    api_key: string;
    quota_reset_at: Date;
  };
}
