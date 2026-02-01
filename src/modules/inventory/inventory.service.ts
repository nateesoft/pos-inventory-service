import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Prisma, ItemStatus } from '@prisma/client';
import {
  CreateInventoryItemDto,
  UpdateInventoryItemDto,
  QueryInventoryDto,
} from './dto';

@Injectable()
export class InventoryService {
  constructor(private prisma: PrismaService) {}

  private generateSku(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `INV-${timestamp}-${random}`;
  }

  async findAll(query: QueryInventoryDto) {
    const { categoryId, supplierId, status, search, lowStock, page = 1, limit = 20 } = query;

    const where: Prisma.InventoryItemWhereInput = {};

    if (categoryId) where.categoryId = categoryId;
    if (supplierId) where.supplierId = supplierId;
    if (status) where.status = status;

    if (lowStock === 'true') {
      where.quantity = {
        lte: this.prisma.inventoryItem.fields.minStock as unknown as number,
      };
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { sku: { contains: search, mode: 'insensitive' } },
        { barcode: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.inventoryItem.findMany({
        where,
        include: {
          category: true,
          supplier: true,
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { name: 'asc' },
      }),
      this.prisma.inventoryItem.count({ where }),
    ]);

    return {
      data: items,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: number) {
    const item = await this.prisma.inventoryItem.findUnique({
      where: { id },
      include: {
        category: true,
        supplier: true,
        movements: {
          take: 10,
          orderBy: { createdAt: 'desc' },
        },
        menuLinks: true,
      },
    });

    if (!item) {
      throw new NotFoundException(`Inventory item with ID ${id} not found`);
    }

    return item;
  }

  async findBySku(sku: string) {
    const item = await this.prisma.inventoryItem.findUnique({
      where: { sku },
      include: {
        category: true,
        supplier: true,
      },
    });

    if (!item) {
      throw new NotFoundException(`Inventory item with SKU ${sku} not found`);
    }

    return item;
  }

  async findByBarcode(barcode: string) {
    const item = await this.prisma.inventoryItem.findUnique({
      where: { barcode },
      include: {
        category: true,
        supplier: true,
      },
    });

    if (!item) {
      throw new NotFoundException(
        `Inventory item with barcode ${barcode} not found`,
      );
    }

    return item;
  }

  async getLowStockItems() {
    const items = await this.prisma.$queryRaw<any[]>`
      SELECT i.*, c.name as "categoryName", s.name as "supplierName"
      FROM pos_inventory."InventoryItem" i
      LEFT JOIN pos_inventory."Category" c ON i."categoryId" = c.id
      LEFT JOIN pos_inventory."Supplier" s ON i."supplierId" = s.id
      WHERE i.quantity <= i."minStock"
      ORDER BY (i.quantity / NULLIF(i."minStock", 0)) ASC
    `;

    return items;
  }

  async getExpiringItems(days: number = 7) {
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + days);

    return this.prisma.inventoryItem.findMany({
      where: {
        expiryDate: {
          lte: futureDate,
          gte: new Date(),
        },
        isPerishable: true,
      },
      include: {
        category: true,
        supplier: true,
      },
      orderBy: { expiryDate: 'asc' },
    });
  }

  async create(createDto: CreateInventoryItemDto) {
    // Check if barcode already exists
    if (createDto.barcode) {
      const existing = await this.prisma.inventoryItem.findUnique({
        where: { barcode: createDto.barcode },
      });
      if (existing) {
        throw new ConflictException(
          `Inventory item with barcode ${createDto.barcode} already exists`,
        );
      }
    }

    // Validate category exists
    const category = await this.prisma.category.findUnique({
      where: { id: createDto.categoryId },
    });
    if (!category) {
      throw new NotFoundException(
        `Category with ID ${createDto.categoryId} not found`,
      );
    }

    // Validate supplier exists if provided
    if (createDto.supplierId) {
      const supplier = await this.prisma.supplier.findUnique({
        where: { id: createDto.supplierId },
      });
      if (!supplier) {
        throw new NotFoundException(
          `Supplier with ID ${createDto.supplierId} not found`,
        );
      }
    }

    const { expiryDate, ...data } = createDto;

    return this.prisma.inventoryItem.create({
      data: {
        ...data,
        sku: this.generateSku(),
        expiryDate: expiryDate ? new Date(expiryDate) : null,
        lastRestocked: new Date(),
      },
      include: {
        category: true,
        supplier: true,
      },
    });
  }

  async update(id: number, updateDto: UpdateInventoryItemDto) {
    await this.findOne(id);

    // Check if barcode already exists on another item
    if (updateDto.barcode) {
      const existing = await this.prisma.inventoryItem.findFirst({
        where: {
          barcode: updateDto.barcode,
          NOT: { id },
        },
      });
      if (existing) {
        throw new ConflictException(
          `Inventory item with barcode ${updateDto.barcode} already exists`,
        );
      }
    }

    // Validate category if provided
    if (updateDto.categoryId) {
      const category = await this.prisma.category.findUnique({
        where: { id: updateDto.categoryId },
      });
      if (!category) {
        throw new NotFoundException(
          `Category with ID ${updateDto.categoryId} not found`,
        );
      }
    }

    // Validate supplier if provided
    if (updateDto.supplierId) {
      const supplier = await this.prisma.supplier.findUnique({
        where: { id: updateDto.supplierId },
      });
      if (!supplier) {
        throw new NotFoundException(
          `Supplier with ID ${updateDto.supplierId} not found`,
        );
      }
    }

    const { expiryDate, ...data } = updateDto;

    return this.prisma.inventoryItem.update({
      where: { id },
      data: {
        ...data,
        expiryDate: expiryDate ? new Date(expiryDate) : undefined,
      },
      include: {
        category: true,
        supplier: true,
      },
    });
  }

  async updateStatus(id: number, status: ItemStatus) {
    await this.findOne(id);

    return this.prisma.inventoryItem.update({
      where: { id },
      data: { status },
    });
  }

  async remove(id: number) {
    const item = await this.findOne(id);

    // Check if item has movements
    const movementCount = await this.prisma.stockMovement.count({
      where: { itemId: id },
    });

    if (movementCount > 0) {
      // Soft delete by marking as discontinued
      return this.prisma.inventoryItem.update({
        where: { id },
        data: { status: ItemStatus.DISCONTINUED },
      });
    }

    // Hard delete if no movements
    return this.prisma.inventoryItem.delete({
      where: { id },
    });
  }

  async getStats() {
    const [totalItems, lowStockCount, outOfStockCount, totalValue] =
      await Promise.all([
        this.prisma.inventoryItem.count({
          where: { status: { not: ItemStatus.DISCONTINUED } },
        }),
        this.prisma.$queryRaw<{ count: bigint }[]>`
          SELECT COUNT(*) as count FROM pos_inventory."InventoryItem"
          WHERE quantity <= "minStock" AND quantity > 0
        `,
        this.prisma.inventoryItem.count({
          where: { status: ItemStatus.OUT_OF_STOCK },
        }),
        this.prisma.$queryRaw<{ total: number }[]>`
          SELECT COALESCE(SUM(quantity * "costPrice"), 0) as total
          FROM pos_inventory."InventoryItem"
          WHERE status != 'DISCONTINUED'
        `,
      ]);

    return {
      totalItems,
      lowStockCount: Number(lowStockCount[0]?.count || 0),
      outOfStockCount,
      totalValue: totalValue[0]?.total || 0,
    };
  }
}
