import { IsString, MinLength, MaxLength } from 'class-validator';

export class FeedbackDto {
  @IsString()
  @MinLength(1)
  @MaxLength(1000)
  message: string;
}
