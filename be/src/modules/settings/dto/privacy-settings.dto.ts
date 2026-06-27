import { IsEnum } from 'class-validator';

export class PrivacySettingsDto {
  @IsEnum(['public', 'private'])
  privacy: string;
}
