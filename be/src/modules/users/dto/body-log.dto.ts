import { IsNumber, IsString, IsOptional, IsDateString, Min } from 'class-validator';

export class BodyLogDto {
  @IsOptional()
  @IsDateString()
  date?: string;

  @IsNumber()
  @Min(20)
  weight: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  bodyFat?: number;

  @IsOptional()
  @IsString()
  notes?: string;
}
