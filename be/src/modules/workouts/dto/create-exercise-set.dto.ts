import { IsBoolean, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CreateExerciseSetDto {
  @IsNumber()
  @Min(1)
  set: number;

  @IsOptional()
  @IsString()
  previous?: string;

  @IsOptional()
  @IsNumber()
  weight?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  reps?: number;

  @IsOptional()
  @IsBoolean()
  complete?: boolean;
}
