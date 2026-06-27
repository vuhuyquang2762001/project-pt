import { IsNumber, IsOptional, IsDateString, Min } from 'class-validator';

export class WaterLogDto {
  @IsOptional()
  @IsDateString()
  date?: string;

  @IsNumber()
  @Min(1)
  amount: number;

  @IsOptional()
  @IsNumber()
  goal?: number;
}
