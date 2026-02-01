import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsNumber, IsString, IsOptional, IsEnum, Min } from 'class-validator';
import { MovementType } from '@prisma/client';

export class CreateStockMovementDto {
  @ApiProperty({ example: 1, description: 'Inventory item ID' })
  @IsInt()
  itemId: number;

  @ApiProperty({ enum: MovementType, example: MovementType.IN })
  @IsEnum(MovementType)
  type: MovementType;

  @ApiProperty({ example: 50, description: 'Quantity (positive number)' })
  @IsNumber()
  @Min(0.01)
  quantity: number;

  @ApiPropertyOptional({ example: 150, description: 'Unit cost for this movement' })
  @IsNumber()
  @Min(0)
  @IsOptional()
  unitCost?: number;

  @ApiPropertyOptional({ example: 'Monthly restocking', description: 'Reason for movement' })
  @IsString()
  @IsOptional()
  reason?: string;

  @ApiPropertyOptional({ example: 'PO-2024-001', description: 'Reference number' })
  @IsString()
  @IsOptional()
  reference?: string;

  @ApiPropertyOptional({ example: 'Additional notes' })
  @IsString()
  @IsOptional()
  notes?: string;
}
