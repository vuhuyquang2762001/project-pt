import { Controller, Get, Put, Body, UseGuards } from '@nestjs/common';
import { SettingsService } from './settings.service';
import { PrivacySettingsDto } from './dto/privacy-settings.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('api/settings')
@UseGuards(JwtAuthGuard)
export class SettingsController {
  constructor(private settingsService: SettingsService) {}

  @Get('privacy')
  getPrivacy(@CurrentUser('id') userId: number) {
    return this.settingsService.getPrivacy(userId);
  }

  @Put('privacy')
  updatePrivacy(@CurrentUser('id') userId: number, @Body() dto: PrivacySettingsDto) {
    return this.settingsService.updatePrivacy(userId, dto);
  }

  @Get('subscription')
  getSubscription(@CurrentUser('id') userId: number) {
    return this.settingsService.getSubscription(userId);
  }
}
