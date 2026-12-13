import { Module } from '@nestjs/common';
import { PersonalAttendanceController } from './personal-attendance.controller';
import { PersonalAttendanceService } from './personal-attendance.service';
@Module({
  controllers: [PersonalAttendanceController],
  providers: [PersonalAttendanceService],
})
export class PersonalAttendanceModule {}
