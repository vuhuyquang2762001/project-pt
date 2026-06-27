import { IsString, IsOptional, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { CreateFoodDto } from './create-food.dto';

export class CreateMealDto {
  @IsOptional()
  @IsString()
  date?: string;

  @IsString()
  mealType: string;

  @IsOptional()
  @IsString()
  note?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateFoodDto)
  foods?: CreateFoodDto[];
}
