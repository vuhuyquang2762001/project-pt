import { IsNumber, IsString, IsOptional, Min, Max } from 'class-validator';

export class SleepLogDto {
  @IsOptional()
  @IsString()
  date?: string;

  @IsNumber()
  @Min(0)
  @Max(24)
  hours: number;

  @IsNumber()
  @Min(1)
  @Max(5)
  quality: number;

  @IsOptional()
  @IsString()
  bedtime?: string;

  @IsOptional()
  @IsString()
  wakeTime?: string;
}
