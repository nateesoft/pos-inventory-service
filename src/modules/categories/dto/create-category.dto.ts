import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  IsBoolean,
  IsInt,
  MinLength,
} from 'class-validator';

export class CreateCategoryDto {
  @ApiProperty({ example: 'เนื้อสัตว์', description: 'Category name' })
  @IsString()
  @MinLength(1)
  name: string;

  @ApiPropertyOptional({ example: 'วัตถุดิบประเภทเนื้อสัตว์' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ example: '#FF5733', description: 'Color for UI' })
  @IsString()
  @IsOptional()
  color?: string;

  @ApiPropertyOptional({ example: 'meat', description: 'Icon identifier' })
  @IsString()
  @IsOptional()
  icon?: string;

  @ApiPropertyOptional({ example: 1, default: 0 })
  @IsInt()
  @IsOptional()
  sortOrder?: number;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
