import { MigrationInterface, QueryRunner } from 'typeorm';

export class PersonalAttendance1710000029000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TABLE personal_attendance_rules (
      corp_id varchar(64) PRIMARY KEY,
      rules jsonb NOT NULL,
      updated_by varchar(64) NOT NULL,
      updated_at timestamptz NOT NULL DEFAULT now()
    )`);
    await queryRunner.query(`CREATE TABLE personal_attendance_records (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      corp_id varchar(64) NOT NULL,
      user_id varchar(64) NOT NULL,
      user_name varchar(64) NOT NULL,
      department_ids jsonb NOT NULL DEFAULT '[]',
      department_names jsonb NOT NULL DEFAULT '[]',
      attendance_date date NOT NULL,
      period varchar(16) NOT NULL,
      kind varchar(16) NOT NULL,
      status varchar(32) NOT NULL,
      longitude double precision NOT NULL,
      latitude double precision NOT NULL,
      accuracy double precision NOT NULL,
      distance_meters double precision NOT NULL,
      reason varchar(1000) NOT NULL DEFAULT '',
      rule_snapshot jsonb NOT NULL,
      checked_in_at timestamptz NOT NULL DEFAULT now(),
      verified_by varchar(64),
      verified_by_name varchar(64),
      verified_at timestamptz,
      CONSTRAINT ck_personal_attendance_period CHECK (period IN ('am', 'pm')),
      CONSTRAINT uq_personal_attendance_slot UNIQUE (corp_id, user_id, attendance_date, period),
      CONSTRAINT ck_personal_attendance_kind CHECK (kind IN ('normal', 'business_trip', 'dispatch', 'field')),
      CONSTRAINT ck_personal_attendance_status CHECK (status IN ('pending', 'confirmed', 'rejected')),
      CONSTRAINT ck_personal_attendance_coordinates CHECK (longitude BETWEEN -180 AND 180 AND latitude BETWEEN -90 AND 90 AND accuracy > 0 AND accuracy <= 200)
    )`);
    await queryRunner.query(
      'CREATE INDEX idx_personal_attendance_company_date ON personal_attendance_records (corp_id, attendance_date, status)',
    );
  }
  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE personal_attendance_records');
    await queryRunner.query('DROP TABLE personal_attendance_rules');
  }
}
