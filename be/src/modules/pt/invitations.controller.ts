import {
  Controller,
  Get,
  Post,
  Param,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { PtService } from './pt.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('api/pt/invitations')
@UseGuards(JwtAuthGuard, RolesGuard)
export class InvitationsController {
  constructor(private ptService: PtService) {}

  @Get()
  @Roles('user')
  getInvitations(@CurrentUser('id') userId: number) {
    return this.ptService.getInvitations(userId);
  }

  @Post(':id/accept')
  @Roles('user')
  acceptInvitation(
    @CurrentUser('id') userId: number,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.ptService.acceptInvitation(userId, id);
  }

  @Post(':id/deny')
  @Roles('user')
  denyInvitation(
    @CurrentUser('id') userId: number,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.ptService.denyInvitation(userId, id);
  }
}
