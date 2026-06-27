import { IsString, IsOptional } from 'class-validator';

export class CreateNotificationDto {
  @IsString()
  type: string;

  @IsString()
  message: string;

  @IsOptional()
  @IsString()
  link?: string;
}
