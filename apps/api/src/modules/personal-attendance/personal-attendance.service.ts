import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { CurrentUser } from 'src/common/interfaces/current-user.interface';
import { attendanceAccess } from '../auth/attendance-access';
import {
  attendancePeriod,
  DEFAULT_ATTENDANCE_RULES,
  distanceMeters,
  shanghaiTime,
} from './attendance-policy';

export interface CheckIn {
  latitude: number;
  longitude: number;
  accuracy: number;
  dutyType: string;
  reason?: string;
}
export interface PublicRules {
  latitude: number;
  longitude: number;
  radiusMeters: number;
  maxAccuracyMeters: number;
}
const defaults: PublicRules = {
  latitude: DEFAULT_ATTENDANCE_RULES.centerLatitude,
  longitude: DEFAULT_ATTENDANCE_RULES.centerLongitude,
  radiusMeters: DEFAULT_ATTENDANCE_RULES.radiusMeters,
  maxAccuracyMeters: DEFAULT_ATTENDANCE_RULES.maxAccuracyMeters,
};
@Injectable()
export class PersonalAttendanceService {
  constructor(private readonly db: DataSource) {}
  private async employee(user: CurrentUser) {
    const [row] = await this.db.query(
      `SELECT name FROM wecom_users WHERE corp_id=$1 AND user_id=$2 AND source_status<>'inactive' AND platform_status='enabled'`,
      [user.corpId, user.userId],
    );
    if (!row) throw new ForbiddenException('仅有效员工可以使用签到');
    return row;
  }
  async rules(user: CurrentUser): Promise<PublicRules> {
    const [row] = await this.db.query(
      'SELECT rules FROM personal_attendance_rules WHERE corp_id=$1',
      [user.corpId],
    );
    return row?.rules ?? defaults;
  }
  async configure(user: CurrentUser, rules: PublicRules) {
    await this.employee(user);
    if (!attendanceAccess(user).canConfigure) throw new ForbiddenException();
    if (
      !rules ||
      !Number.isFinite(rules.latitude) ||
      Math.abs(rules.latitude) > 90 ||
      !Number.isFinite(rules.longitude) ||
      Math.abs(rules.longitude) > 180 ||
      !Number.isFinite(rules.radiusMeters) ||
      rules.radiusMeters < 1 ||
      rules.radiusMeters > 100000 ||
      !Number.isFinite(rules.maxAccuracyMeters) ||
      rules.maxAccuracyMeters < 1 ||
      rules.maxAccuracyMeters > 200
    )
      throw new BadRequestException('规则配置无效');
    const clean = {
      latitude: rules.latitude,
      longitude: rules.longitude,
      radiusMeters: rules.radiusMeters,
      maxAccuracyMeters: rules.maxAccuracyMeters,
    };
    await this.db.query(
      `INSERT INTO personal_attendance_rules(corp_id,rules,updated_by) VALUES($1,$2,$3) ON CONFLICT(corp_id) DO UPDATE SET rules=$2,updated_by=$3,updated_at=now()`,
      [user.corpId, JSON.stringify(clean), user.userId],
    );
    return clean;
  }
  private record(r: any) {
    return {
      id: r.id,
      userId: r.user_id,
      name: r.user_name,
      departments: r.department_names,
      date:
        typeof r.attendance_date === 'string'
          ? r.attendance_date.slice(0, 10)
          : shanghaiTime(r.attendance_date).date,
      period: r.period,
      occurredAt: new Date(r.checked_in_at).toISOString(),
      latitude: r.latitude,
      longitude: r.longitude,
      accuracy: r.accuracy,
      distanceMeters: r.distance_meters,
      dutyType: r.kind,
      reason: r.reason || null,
      status: r.status,
    };
  }
  async checkIn(user: CurrentUser, input: CheckIn) {
    const employee = await this.employee(user);
    const rules = await this.rules(user);
    if (
      !input ||
      !Number.isFinite(input.latitude) ||
      Math.abs(input.latitude) > 90 ||
      !Number.isFinite(input.longitude) ||
      Math.abs(input.longitude) > 180 ||
      !Number.isFinite(input.accuracy) ||
      input.accuracy <= 0 ||
      input.accuracy > rules.maxAccuracyMeters
    )
      throw new BadRequestException('定位无效或定位精度不足，请重新定位');
    if (
      !['normal', 'business_trip', 'dispatch', 'field'].includes(input.dutyType)
    )
      throw new BadRequestException('签到类型无效');
    if (
      input.reason !== undefined &&
      (typeof input.reason !== 'string' || input.reason.length > 1000)
    )
      throw new BadRequestException('原因最多 1000 字');
    const now = new Date();
    const date = shanghaiTime(now).date;
    const period = attendancePeriod(now, DEFAULT_ATTENDANCE_RULES);
    if (!period) throw new BadRequestException('当前不在签到时段');
    const distance = distanceMeters(input.latitude, input.longitude, {
      ...DEFAULT_ATTENDANCE_RULES,
      centerLatitude: rules.latitude,
      centerLongitude: rules.longitude,
    });
    const outside = distance > rules.radiusMeters;
    if (outside && (input.dutyType === 'normal' || !input.reason?.trim()))
      throw new BadRequestException('范围外签到请选择外勤类型并填写原因');
    if (input.dutyType !== 'normal' && !input.reason?.trim())
      throw new BadRequestException('外勤签到须填写原因');
    const departments = user.departmentIds ?? [];
    try {
      const [row] = await this.db.query(
        `INSERT INTO personal_attendance_records(corp_id,user_id,user_name,department_ids,department_names,attendance_date,period,kind,status,latitude,longitude,accuracy,distance_meters,reason,rule_snapshot,checked_in_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) RETURNING *`,
        [
          user.corpId,
          user.userId,
          employee.name,
          JSON.stringify(departments),
          JSON.stringify(user.departments),
          date,
          period === 'morning' ? 'am' : 'pm',
          input.dutyType,
          outside || input.dutyType !== 'normal' ? 'pending' : 'confirmed',
          input.latitude,
          input.longitude,
          input.accuracy,
          distance,
          input.reason?.trim() || '',
          JSON.stringify(rules),
          now,
        ],
      );
      return this.record(row);
    } catch (error) {
      if ((error as { code?: string }).code === '23505')
        throw new ConflictException('该时段已签到');
      throw error;
    }
  }
  private month(value?: string) {
    const month = value ?? shanghaiTime(new Date()).month;
    if (typeof month !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month))
      throw new BadRequestException('月份格式无效');
    return month;
  }
  async list(user: CurrentUser, month?: string, manage = false) {
    await this.employee(user);
    const access = attendanceAccess(user);
    if (manage && access.scope === 'self') throw new ForbiddenException();
    const parameters: unknown[] = [user.corpId, this.month(month)];
    let filter = '';
    if (!manage) {
      parameters.push(user.userId);
      filter = ' AND user_id=$3';
    } else if (access.scope === 'department') {
      parameters.push(JSON.stringify(access.departmentIds));
      filter =
        ' AND EXISTS (SELECT 1 FROM jsonb_array_elements_text(department_ids) d WHERE d.value IN (SELECT jsonb_array_elements_text($3::jsonb)))';
    }
    const rows: any[] = await this.db.query(
      `SELECT * FROM personal_attendance_records WHERE corp_id=$1 AND to_char(attendance_date,'YYYY-MM')=$2${filter} ORDER BY attendance_date DESC, checked_in_at DESC`,
      parameters,
    );
    return {
      serverTime: new Date().toISOString(),
      rules: await this.rules(user),
      records: rows.map((row: any) => this.record(row)),
      scope: access.scope,
      canExport: access.canExport,
      canConfigure: access.canConfigure,
    };
  }
  async review(user: CurrentUser, id: string, decision: string) {
    await this.employee(user);
    const access = attendanceAccess(user);
    if (access.scope === 'self') throw new ForbiddenException();
    if (!['confirmed', 'rejected'].includes(decision))
      throw new BadRequestException('核实结果无效');
    if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id))
      throw new BadRequestException('记录编号无效');
    const parameters: unknown[] = [
      id,
      user.corpId,
      decision,
      user.userId,
      user.name,
    ];
    let filter = '';
    if (access.scope === 'department') {
      parameters.push(JSON.stringify(access.departmentIds));
      filter =
        ' AND EXISTS (SELECT 1 FROM jsonb_array_elements_text(department_ids) d WHERE d.value IN (SELECT jsonb_array_elements_text($6::jsonb)))';
    }
    const rows: any[] = await this.db.query(
      `WITH changed AS (UPDATE personal_attendance_records SET status=$3,verified_by=$4,verified_by_name=$5,verified_at=now() WHERE id=$1 AND corp_id=$2 AND user_id<>$4 AND status='pending'${filter} RETURNING *) SELECT * FROM changed`,
      parameters,
    );
    if (!rows.length)
      throw new NotFoundException('无可核实记录或不在管理范围内');
    return this.record(rows[0]);
  }
}
