import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  Query,
  Res,
  UseGuards,
  ForbiddenException,
} from '@nestjs/common';
import { Response } from 'express';
import { Workbook } from 'exceljs';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { CurrentUserDecorator } from 'src/common/decorators/current-user.decorator';
import { CurrentUser } from 'src/common/interfaces/current-user.interface';
import { attendanceAccess } from '../auth/attendance-access';
import {
  CheckIn,
  PersonalAttendanceService,
  PublicRules,
} from './personal-attendance.service';
@Controller('/api/v1/personal-attendance')
@UseGuards(JwtAuthGuard)
export class PersonalAttendanceController {
  constructor(private readonly service: PersonalAttendanceService) {}
  @Get('me') me(
    @CurrentUserDecorator() user: CurrentUser,
    @Query('month') month?: string,
  ) {
    return this.service.list(user, month);
  }
  @Get('manage') manage(
    @CurrentUserDecorator() user: CurrentUser,
    @Query('month') month?: string,
  ) {
    return this.service.list(user, month, true);
  }
  @Post('check-in') checkIn(
    @CurrentUserDecorator() user: CurrentUser,
    @Body() input: CheckIn,
  ) {
    return this.service.checkIn(user, input);
  }
  @Post(':id/review') review(
    @CurrentUserDecorator() user: CurrentUser,
    @Param('id') id: string,
    @Body() body: { decision: string },
  ) {
    return this.service.review(user, id, body?.decision);
  }
  @Put('rules') rules(
    @CurrentUserDecorator() user: CurrentUser,
    @Body() rules: PublicRules,
  ) {
    return this.service.configure(user, rules);
  }
  @Get('export') async export(
    @CurrentUserDecorator() user: CurrentUser,
    @Query('month') month: string,
    @Res() response: Response,
  ) {
    const access = attendanceAccess(user);
    if (!access.canExport || access.scope !== 'company')
      throw new ForbiddenException('仅公司管理人员可以导出');
    const result = await this.service.list(user, month, true);
    const workbook = new Workbook();
    const sheet = workbook.addWorksheet('签到明细');
    sheet.columns = [
      { header: '姓名', key: 'name' },
      { header: '部门', key: 'departments' },
      { header: '日期', key: 'date' },
      { header: '时段', key: 'period' },
      { header: '签到时间', key: 'occurredAt' },
      { header: '类型', key: 'dutyType' },
      { header: '状态', key: 'status' },
      { header: '原因', key: 'reason' },
      { header: '距离（米）', key: 'distanceMeters' },
      { header: '精度（米）', key: 'accuracy' },
    ];
    result.records.forEach((record) =>
      sheet.addRow({
        ...record,
        departments: record.departments.join('、'),
        period: record.period === 'am' ? '上午' : '下午',
        occurredAt: new Intl.DateTimeFormat('zh-CN', {
          timeZone: 'Asia/Shanghai',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        }).format(new Date(record.occurredAt)),
        dutyType: (
          {
            normal: '正常',
            business_trip: '出差',
            dispatch: '外派',
            field: '外勤',
          } as Record<string, string>
        )[record.dutyType],
        status: (
          {
            confirmed: '已确认',
            pending: '待核实',
            rejected: '未通过',
          } as Record<string, string>
        )[record.status],
      }),
    );
    response.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    response.setHeader(
      'Content-Disposition',
      'attachment; filename="personal-attendance.xlsx"',
    );
    response.send(Buffer.from(await workbook.xlsx.writeBuffer()));
  }
}
