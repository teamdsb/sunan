import { ForbiddenException } from '@nestjs/common';
import { WorkbenchService } from './workbench.service';

describe('Legacy attendance isolation', () => {
  const setup = () => {
    const service = Object.create(WorkbenchService.prototype) as Record<
      string,
      any
    >;
    service.mustGetModule = jest
      .fn()
      .mockResolvedValue({ visibleRoles: ['business'] });
    service.participantRepository = {
      exist: jest.fn().mockResolvedValue(true),
    };
    return service;
  };
  const user = {
    userId: 'employee',
    roles: ['business'],
    departments: ['业务部'],
    departmentIds: [5],
  };
  const record = {
    moduleCode: 'business_signin_desk',
    departmentCode: 'business',
    ownerUserId: 'other',
    payload: {},
  };

  it('does not allow participants, department membership or a shared vessel to expose another employee attendance', async () => {
    const service = setup();
    expect(await service.canReadRecord(record, user)).toBe(false);
    expect(
      await service.canReadRecord({ ...record, ownerUserId: 'employee' }, user),
    ).toBe(true);
    expect(
      await service.canReadRecord(
        {
          ...record,
          ownerUserId: 'employee',
          payload: { employeeUserId: 'other' },
        },
        user,
      ),
    ).toBe(false);
    await expect(service.assertRecordVisible(record, user)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('limits department leaders while allowing attendance administrators across modules', async () => {
    const service = setup();
    expect(
      await service.canReadRecord(record, {
        ...user,
        roles: ['business', 'attendance_department_manager'],
      }),
    ).toBe(true);
    expect(
      await service.canReadRecord(
        { ...record, departmentCode: 'finance' },
        { ...user, roles: ['business', 'attendance_department_manager'] },
      ),
    ).toBe(false);
    expect(
      await service.canReadRecord(
        { ...record, departmentCode: 'finance' },
        { ...user, roles: ['attendance_company_manager'] },
      ),
    ).toBe(true);
  });

  it('denies personal report access and foreign department report access before reading records', async () => {
    const service = setup();
    service.recordRepository = { find: jest.fn() };
    await expect(
      service.listRecords({ requiresApproval: true }, user),
    ).rejects.toThrow(ForbiddenException);
    await expect(service.attendanceData(user)).rejects.toThrow(
      ForbiddenException,
    );
    await expect(
      service.attendanceData(
        { ...user, roles: ['business', 'attendance_department_manager'] },
        '2026-12',
        'finance',
      ),
    ).rejects.toThrow(ForbiddenException);
    expect(service.recordRepository.find).not.toHaveBeenCalled();
    expect(() =>
      service.assertAttendanceAdmin({
        ...user,
        roles: ['business', 'attendance_department_manager'],
      }),
    ).toThrow(ForbiddenException);
  });

  it('applies attendance scope before database pagination and count while preserving other modules', () => {
    const service = setup();
    const builder = {
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
    };
    service.recordRepository = {
      createQueryBuilder: jest.fn().mockReturnValue(builder),
    };
    service.createVisibleRecordQuery(user, [
      'business_signin_desk',
      'business_operation_flow',
    ]);
    expect(builder.andWhere).toHaveBeenCalledWith(
      expect.stringContaining(
        'record.module_code NOT IN (:...attendanceCodes)',
      ),
      expect.objectContaining({
        attendanceCodes: ['business_signin_desk'],
        attendanceUserId: 'employee',
      }),
    );
  });

  it('keeps non-attendance business record permissions unchanged', async () => {
    const service = setup();
    expect(
      await service.canReadRecord(
        { ...record, moduleCode: 'business_operation_flow' },
        user,
      ),
    ).toBe(true);
  });
});
