import { baseApi } from '../../app/baseApi';
export interface AttendanceRules {
  latitude: number;
  longitude: number;
  radiusMeters: number;
  maxAccuracyMeters: number;
}
export type DutyType = 'normal' | 'business_trip' | 'dispatch' | 'field';
export interface AttendanceRecord {
  id: string;
  userId: string;
  name: string;
  departments: string[];
  date: string;
  period: 'am' | 'pm';
  occurredAt: string;
  latitude: number;
  longitude: number;
  accuracy: number;
  distanceMeters: number;
  dutyType: DutyType;
  reason: string | null;
  status: 'confirmed' | 'pending' | 'rejected';
}
export interface AttendanceOverview {
  serverTime: string;
  rules: AttendanceRules;
  records: AttendanceRecord[];
  scope: 'self' | 'department' | 'company';
  canExport: boolean;
  canConfigure: boolean;
}
const api = baseApi
  .enhanceEndpoints({ addTagTypes: ['PersonalAttendance'] })
  .injectEndpoints({
    endpoints: (builder) => ({
      getPersonalAttendance: builder.query<
        AttendanceOverview,
        { month: string; scopeKey: string }
      >({
        query: ({ month }) => ({
          url: '/personal-attendance/me',
          params: { month },
        }),
        transformResponse: (response: { data: AttendanceOverview }) =>
          response.data,
        providesTags: ['PersonalAttendance'],
      }),
      getManagedAttendance: builder.query<
        AttendanceOverview,
        { month: string; scopeKey: string }
      >({
        query: ({ month }) => ({
          url: '/personal-attendance/manage',
          params: { month },
        }),
        transformResponse: (response: { data: AttendanceOverview }) =>
          response.data,
        providesTags: ['PersonalAttendance'],
      }),
      checkIn: builder.mutation<
        AttendanceRecord,
        {
          latitude: number;
          longitude: number;
          accuracy: number;
          dutyType: DutyType;
          reason?: string;
        }
      >({
        query: (data) => ({
          url: '/personal-attendance/check-in',
          method: 'POST',
          data,
        }),
        transformResponse: (response: { data: AttendanceRecord }) =>
          response.data,
        invalidatesTags: ['PersonalAttendance'],
      }),
      reviewPersonalAttendance: builder.mutation<
        AttendanceRecord,
        { id: string; decision: 'confirmed' | 'rejected' }
      >({
        query: ({ id, ...data }) => ({
          url: `/personal-attendance/${id}/review`,
          method: 'POST',
          data,
        }),
        transformResponse: (response: { data: AttendanceRecord }) =>
          response.data,
        invalidatesTags: ['PersonalAttendance'],
      }),
      updateAttendanceRules: builder.mutation<AttendanceRules, AttendanceRules>(
        {
          query: (data) => ({
            url: '/personal-attendance/rules',
            method: 'PUT',
            data,
          }),
          transformResponse: (response: { data: AttendanceRules }) =>
            response.data,
          invalidatesTags: ['PersonalAttendance'],
        },
      ),
    }),
  });
export const {
  useGetPersonalAttendanceQuery,
  useGetManagedAttendanceQuery,
  useCheckInMutation,
  useReviewPersonalAttendanceMutation,
  useUpdateAttendanceRulesMutation,
} = api;
