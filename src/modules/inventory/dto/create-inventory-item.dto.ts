import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  IsBoolean,
  IsNumber,
  IsInt,
  IsDateString,
  IsEnum,
  Min,
  MinLength,
} from 'class-validator';
import { ItemStatus } from '@prisma/client';

export class CreateInventoryItemDto {
  @ApiProperty({ example: 'หมูสับ', description: 'Item name' })
  @IsString()
  @MinLength(1)
  name: string;

  @ApiPropertyOptional({ example: 'หมูสับสดคุณภาพดี' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ example: 1, description: 'Category ID' })
  @IsInt()
  categoryId: number;

  @ApiPropertyOptional({ example: 1, description: 'Supplier ID' })
  @IsInt()
  @IsOptional()
  supplierId?: number;

  @ApiProperty({ example: 100, description: 'Current quantity' })
  @IsNumber()
  @Min(0)
  quantity: number;

  @ApiProperty({ example: 'kg', description: 'Unit of measurement' })
  @IsString()
  unit: string;

  @ApiPropertyOptional({ example: 10, description: 'Minimum stock level' })
  @IsNumber()
  @Min(0)
  @IsOptional()
  minStock?: number;

  @ApiPropertyOptional({ example: 500, description: 'Maximum stock capacity' })
  @IsNumber()
  @Min(0)
  @IsOptional()
  maxStock?: number;

  @ApiPropertyOptional({ example: 20, description: 'Reorder point' })
  @IsNumber()
  @Min(0)
  @IsOptional()
  reorderPoint?: number;

  @ApiProperty({ example: 150, description: 'Cost price per unit' })
  @IsNumber()
  @Min(0)
  costPrice: number;

  @ApiPropertyOptional({ example: 180, description: 'Selling price per unit' })
  @IsNumber()
  @Min(0)
  @IsOptional()
  sellingPrice?: number;

  @ApiPropertyOptional({ example: '1234567890123', description: 'Barcode' })
  @IsString()
  @IsOptional()
  barcode?: string;

  @ApiPropertyOptional({ example: 'Shelf A-1', description: 'Storage location' })
  @IsString()
  @IsOptional()
  location?: string;

  @ApiPropertyOptional({
    example: '2024-12-31',
    description: 'Expiry date (ISO format)',
  })
  @IsDateString()
  @IsOptional()
  expiryDate?: string;

  @ApiPropertyOptional({ example: 'https://example.com/image.jpg' })
  @IsString()
  @IsOptional()
  image?: string;

  @ApiPropertyOptional({
    enum: ItemStatus,
    default: ItemStatus.ACTIVE,
  })
  @IsEnum(ItemStatus)
  @IsOptional()
  status?: ItemStatus;

  @ApiPropertyOptional({ default: false, description: 'Is perishable item' })
  @IsBoolean()
  @IsOptional()
  isPerishable?: boolean;
}
