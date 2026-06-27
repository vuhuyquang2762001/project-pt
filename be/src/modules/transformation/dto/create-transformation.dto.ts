import { IsNumber, IsString, IsOptional, Min } from 'class-validator';

export class CreateTransformationDto {
  @IsOptional()
  @IsString()
  date?: string;

  @IsOptional()
  @IsNumber()
  @Min(20)
  weight?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  bodyFat?: number;

  @IsOptional()
  @IsString()
  notes?: string;
}
