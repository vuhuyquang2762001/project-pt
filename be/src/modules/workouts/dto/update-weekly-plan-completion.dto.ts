import { IsBoolean, IsString } from 'class-validator';

export class UpdateWeeklyPlanCompletionDto {
  @IsString()
  date: string;

  @IsString()
  exerciseName: string;

  @IsBoolean()
  completed: boolean;
}
