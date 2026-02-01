import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsArray, ValidateNested, IsInt, IsNumber, Min } from 'class-validator';
import { Type } from 'class-transformer';

class OrderItemDto {
  @ApiProperty({ example: 1, description: 'Menu item ID' })
  @IsInt()
  menuItemId: number;

  @ApiProperty({ example: 2, description: 'Quantity ordered' })
  @IsNumber()
  @Min(1)
  quantity: number;
}

export class DeductStockDto {
  @ApiProperty({ example: 'ORD-ABC123', description: 'Order ID from food-ordering' })
  @IsString()
  orderId: string;

  @ApiProperty({ type: [OrderItemDto], description: 'List of ordered items' })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items: OrderItemDto[];
}
