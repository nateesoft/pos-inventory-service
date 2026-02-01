import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsInt, IsEnum, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ItemStatus } from '@prisma/client';

export class QueryInventoryDto {
  @ApiPropertyOptional({ description: 'Filter by category ID' })
  @IsInt()
  @Type(() => Number)
  @IsOptional()
  categoryId?: number;

  @ApiPropertyOptional({ description: 'Filter by supplier ID' })
  @IsInt()
  @Type(() => Number)
  @IsOptional()
  supplierId?: number;

  @ApiPropertyOptional({ enum: ItemStatus, description: 'Filter by status' })
  @IsEnum(ItemStatus)
  @IsOptional()
  status?: ItemStatus;

  @ApiPropertyOptional({ description: 'Search by name, SKU, or barcode' })
  @IsString()
  @IsOptional()
  search?: string;

  @ApiPropertyOptional({ description: 'Filter low stock items only' })
  @IsOptional()
  lowStock?: string;

  @ApiPropertyOptional({ default: 1 })
  @IsInt()
  @Min(1)
  @Type(() => Number)
  @IsOptional()
  page?: number = 1;

  @ApiPropertyOptional({ default: 20 })
  @IsInt()
  @Min(1)
  @Type(() => Number)
  @IsOptional()
  limit?: number = 20;
}
