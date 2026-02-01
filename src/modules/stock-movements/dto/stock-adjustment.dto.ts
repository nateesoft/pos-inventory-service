import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsNumber, IsString, IsOptional, Min } from 'class-validator';

export class StockAdjustmentDto {
  @ApiProperty({ example: 1, description: 'Inventory item ID' })
  @IsInt()
  itemId: number;

  @ApiProperty({ example: 100, description: 'New quantity to set' })
  @IsNumber()
  @Min(0)
  newQuantity: number;

  @ApiProperty({ example: 'Physical count adjustment', description: 'Reason for adjustment' })
  @IsString()
  reason: string;

  @ApiPropertyOptional({ example: 'Additional notes' })
  @IsString()
  @IsOptional()
  notes?: string;
}
