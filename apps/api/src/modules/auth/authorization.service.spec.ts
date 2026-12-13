import { ForbiddenException, UnauthorizedException } from '@nestjs/common';

import { WecomUserEntity } from 'src/database/entities/wecom-user.entity';
import { AuthorizationService } from 'src/modules/auth/authorization.service';
import { RoleResolverService } from 'src/modules/auth/role-resolver.service';
import { attendanceAccess, canViewApprovalBoard } from './attendance-access';

function makeUser(overrides: Partial<WecomUserEntity> = {}): WecomUserEntity {
  return {
    id: 'uuid-1',
    userId: 'member-1',
    corpId: 'ww-test-corp',
    name: '成员',
    avatarUrl: null,
    departmentIds: [6],
    departmentCodes: ['shipping_dept'],
    departmentNames: ['船务部'],
    position: '船长',
    isSystemAdmin: false,
    sourceStatus: 'active',
    sourceStatusUpdatedAt: new Date(),
    lastLoginAt: null,
    loginStatus: 'unknown',
    lastSyncAt: new Date(),
    sourceRevision: 10,
    sourceBatchId: null,
    platformStatus: 'enabled',
    platformStatusReason: null,
    platformStatusChangedAt: null,
    departmentMode: 'follow_wecom',
    manualDepartmentIds: [],
    roleMode: 'auto',
    manualRoles: [],
    authorizationVersion: 1,
    rawProfile: {},
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

describe('AuthorizationService', () => {
  const repository = { manager: { transaction: jest.fn() } };
  const dataSource = { query: jest.fn(), getRepository: jest.fn().mockReturnValue({ find: jest.fn().mockResolvedValue([]) }) };
  const adminService = { isSystemAdmin: jest.fn((userId: string) => userId === 'admin-1') };

  beforeEach(() => jest.clearAllMocks());

  function createService() {
    return new AuthorizationService(
      repository as never,
      dataSource as never,
      new RoleResolverService(),
      adminService as never,
    );
  }

  it('separates explicitly granted attendance and approval permissions from automatic business roles', async () => {
    const service = createService();
    const member = makeUser({ departmentIds: [1, 4], departmentNames: ['公司成员', '财务部'], position: null });
    const ordinary = await service.toCurrentUser(member);
    expect(ordinary.roles).toContain('finance');
    expect(attendanceAccess(ordinary).scope).toBe('self');
    expect(canViewApprovalBoard(ordinary)).toBe(false);
    member.manualRoles = ['attendance_department_manager', 'business'];
    const lead = await service.toCurrentUser(member);
    expect(lead.roles).toContain('finance');
    expect(lead.roles).not.toContain('business');
    expect(attendanceAccess(lead)).toMatchObject({ scope: 'department', departmentIds: [4], departmentCodes: ['finance'], canExport: false });
    expect(canViewApprovalBoard(lead)).toBe(false);
    member.departmentIds = [1, 2];
    expect(attendanceAccess(await service.toCurrentUser(member)).scope).toBe('self');
    member.manualRoles = ['approval_board_viewer'];
    const viewer = await service.toCurrentUser(member);
    expect(canViewApprovalBoard(viewer)).toBe(true);
    expect(attendanceAccess(viewer).scope).toBe('self');
  });

  it('lets manual roles replace automatic department and position roles, including an explicit empty list', async () => {
    const service = createService();
    const user = makeUser({
      departmentMode: 'manual',
      manualDepartmentIds: [1],
      roleMode: 'manual',
      manualRoles: [],
      position: '船长',
    });

    expect(await service.getEffectiveAuthorization(user)).toMatchObject({
      departmentIds: [1],
      departmentCodes: [],
      roles: ['all_authenticated'],
      isAdmin: false,
    });
  });

  it('resolves effective department codes from manually selected departments', async () => {
    const service = createService();
    const user = makeUser({
      departmentIds: [6],
      departmentCodes: ['shipping_dept'],
      departmentNames: ['船务部'],
      departmentMode: 'manual',
      manualDepartmentIds: [4, 6],
      roleMode: 'manual',
      manualRoles: ['shipping'],
    });

    expect(await service.getEffectiveAuthorization(user)).toMatchObject({
      departmentIds: [4, 6],
      departmentCodes: ['finance_dept', 'shipping_dept'],
      roles: ['all_authenticated', 'shipping'],
    });
  });

  it('uses the current enterprise department dictionary for manual department roles on every request', async () => {
    const departments = { find: jest.fn().mockResolvedValue([{ departmentId: 99, name: '财务部' }]) };
    const source = { getRepository: jest.fn().mockReturnValue(departments) };
    const service = new AuthorizationService(repository as never, source as never, new RoleResolverService(), adminService as never);
    const user = makeUser({ departmentMode: 'manual', manualDepartmentIds: [99], roleMode: 'auto' });

    expect(await service.getEffectiveAuthorization(user)).toMatchObject({
      departmentIds: [99], departments: ['财务部'], departmentCodes: ['finance_dept'],
      roles: ['all_authenticated', 'finance'],
    });
    expect(departments.find).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ corpId: user.corpId }) }));

    departments.find.mockResolvedValue([{ departmentId: 99, name: '业务部' }]);
    expect(await service.toCurrentUser(user)).toMatchObject({ departments: ['业务部'], roles: ['all_authenticated', 'business'] });
    expect(await service.toAuthenticatedUser(user)).toMatchObject({ department: ['业务部'], roles: ['all_authenticated', 'business'] });
  });

  it('allows an env administrator to bypass platform disabled but not an unavailable source account', async () => {
    const service = createService();
    const disabledAdmin = makeUser({ userId: 'admin-1', platformStatus: 'disabled' });
    expect((await service.getEffectiveAuthorization(disabledAdmin)).roles).toEqual(
      expect.arrayContaining(['system_admin']),
    );

    await expect(
      service.getEffectiveAuthorization({ ...disabledAdmin, sourceStatus: 'inactive' }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('rejects users from another enterprise before calculating roles', async () => {
    const service = createService();
    await expect(
      service.getEffectiveAuthorization(makeUser({ corpId: 'other-corp' })),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('ignores an older source revision without touching the existing user', async () => {
    const existing = makeUser({ sourceRevision: 10 });
    const manager = {
      findOne: jest.fn().mockResolvedValue(existing),
      update: jest.fn(),
    };
    repository.manager.transaction.mockImplementation(async (callback: (manager: unknown) => unknown) => callback(manager));
    const service = createService();

    const result = await service.applySourceProfile({
      userId: existing.userId,
      corpId: existing.corpId,
      name: '旧资料',
      avatarUrl: null,
      departmentIds: [3],
      departmentNames: ['总经办'],
      departmentCodes: ['general_office'],
      position: null,
      rawProfile: {},
      sourceStatus: 'active',
      sourceRevision: 9,
    });

    expect(result.ignored).toBe(true);
    expect(manager.update).not.toHaveBeenCalled();
  });

  it('does not erase a known source status when a partial source response omits status', async () => {
    const existing = makeUser({ sourceStatus: 'active', sourceRevision: 10 });
    const manager = {
      findOne: jest.fn().mockResolvedValue(existing),
      update: jest.fn(),
      findOneOrFail: jest.fn().mockResolvedValue({ ...existing, sourceRevision: 11 }),
    };
    repository.manager.transaction.mockImplementation(async (callback: (manager: unknown) => unknown) => callback(manager));
    const service = createService();

    await service.applySourceProfile({
      userId: existing.userId,
      corpId: existing.corpId,
      name: existing.name,
      avatarUrl: existing.avatarUrl,
      departmentIds: existing.departmentIds,
      departmentNames: existing.departmentNames,
      departmentCodes: existing.departmentCodes,
      position: existing.position,
      rawProfile: {},
      sourceStatus: 'unknown',
      sourceRevision: 11,
    });

    expect(manager.update).toHaveBeenCalledWith(
      WecomUserEntity,
      { id: existing.id },
      expect.objectContaining({ sourceStatus: 'active' }),
    );
  });
});
