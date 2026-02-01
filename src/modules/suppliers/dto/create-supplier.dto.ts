import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  IsBoolean,
  IsNumber,
  IsEmail,
  Min,
  Max,
  MinLength,
} from 'class-validator';

export class CreateSupplierDto {
  @ApiProperty({ example: 'บริษัท อาหารสด จำกัด', description: 'Supplier name' })
  @IsString()
  @MinLength(1)
  name: string;

  @ApiPropertyOptional({ example: 'คุณสมชาย', description: 'Contact person' })
  @IsString()
  @IsOptional()
  contact?: string;

  @ApiPropertyOptional({ example: 'supplier@example.com' })
  @IsEmail()
  @IsOptional()
  email?: string;

  @ApiPropertyOptional({ example: '02-123-4567' })
  @IsString()
  @IsOptional()
  phone?: string;

  @ApiPropertyOptional({ example: '123 ถ.สุขุมวิท กรุงเทพฯ' })
  @IsString()
  @IsOptional()
  address?: string;

  @ApiPropertyOptional({ example: '0123456789012', description: 'Tax ID' })
  @IsString()
  @IsOptional()
  taxId?: string;

  @ApiPropertyOptional({ example: 4.5, minimum: 0, maximum: 5 })
  @IsNumber()
  @Min(0)
  @Max(5)
  @IsOptional()
  rating?: number;

  @ApiPropertyOptional({ example: 'Reliable supplier for fresh produce' })
  @IsString()
  @IsOptional()
  notes?: string;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
