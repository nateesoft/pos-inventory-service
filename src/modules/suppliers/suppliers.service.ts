import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateSupplierDto, UpdateSupplierDto } from './dto';

@Injectable()
export class SuppliersService {
  constructor(private prisma: PrismaService) {}

  private generateSupplierId(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `SUP-${timestamp}-${random}`;
  }

  async findAll(isActive?: boolean) {
    const where: any = {};
    if (isActive !== undefined) {
      where.isActive = isActive;
    }

    return this.prisma.supplier.findMany({
      where,
      include: {
        _count: {
          select: { items: true },
        },
      },
      orderBy: { name: 'asc' },
    });
  }

  async findOne(id: number) {
    const supplier = await this.prisma.supplier.findUnique({
      where: { id },
      include: {
        _count: {
          select: { items: true },
        },
      },
    });

    if (!supplier) {
      throw new NotFoundException(`Supplier with ID ${id} not found`);
    }

    return supplier;
  }

  async findItems(id: number) {
    await this.findOne(id);

    return this.prisma.inventoryItem.findMany({
      where: { supplierId: id },
      include: {
        category: true,
      },
      orderBy: { name: 'asc' },
    });
  }

  async create(createSupplierDto: CreateSupplierDto) {
    return this.prisma.supplier.create({
      data: {
        ...createSupplierDto,
        supplierId: this.generateSupplierId(),
      },
    });
  }

  async update(id: number, updateSupplierDto: UpdateSupplierDto) {
    await this.findOne(id);

    return this.prisma.supplier.update({
      where: { id },
      data: updateSupplierDto,
    });
  }

  async remove(id: number) {
    const supplier = await this.findOne(id);

    // Check if supplier has items
    const itemCount = await this.prisma.inventoryItem.count({
      where: { supplierId: id },
    });

    if (itemCount > 0) {
      throw new ConflictException(
        `Cannot delete supplier "${supplier.name}" because it has ${itemCount} item(s)`,
      );
    }

    return this.prisma.supplier.delete({
      where: { id },
    });
  }
}
