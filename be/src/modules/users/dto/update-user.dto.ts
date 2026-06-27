import { IsString, IsNumber, IsEnum, IsOptional, Min, Max } from 'class-validator';

export class UpdateUserDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsEnum(['male', 'female', 'other'])
  biologicalSex?: 'male' | 'female' | 'other';

  @IsOptional()
  @IsNumber()
  @Min(50)
  @Max(250)
  height?: number;

  @IsOptional()
  @IsNumber()
  @Min(20)
  @Max(300)
  weight?: number;

  @IsOptional()
  @IsNumber()
  @Min(10)
  @Max(120)
  age?: number;

  @IsOptional()
  @IsEnum(['lose', 'maintain', 'gain'])
  goal?: string;

  @IsOptional()
  @IsEnum(['beginner', 'intermediate', 'advanced'])
  level?: string;

  @IsOptional()
  @IsEnum(['morning', 'afternoon', 'evening'])
  schedule?: string;
}
