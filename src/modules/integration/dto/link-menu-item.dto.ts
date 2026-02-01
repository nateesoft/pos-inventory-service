import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsNumber, IsOptional, IsBoolean, Min } from 'class-validator';

export class LinkMenuItemDto {
  @ApiProperty({ example: 1, description: 'Inventory item ID' })
  @IsInt()
  inventoryItemId: number;

  @ApiProperty({ example: 1, description: 'Menu item ID from food-ordering service' })
  @IsInt()
  menuItemId: number;

  @ApiPropertyOptional({ example: 0.5, description: 'Quantity of inventory used per menu item (default: 1)' })
  @IsNumber()
  @Min(0.01)
  @IsOptional()
  quantityPerUnit?: number;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
