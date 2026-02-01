import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { MovementType, ItemStatus, Prisma } from '@prisma/client';
import {
  CreateStockMovementDto,
  StockAdjustmentDto,
  QueryMovementsDto,
} from './dto';
import { CurrentUserData } from '../../common/decorators/current-user.decorator';

@Injectable()
export class StockMovementsService {
  constructor(private prisma: PrismaService) {}

  private generateMovementId(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `MOV-${timestamp}-${random}`;
  }

  async findAll(query: QueryMovementsDto) {
    const { itemId, type, userId, startDate, endDate, page = 1, limit = 20 } = query;

    const where: Prisma.StockMovementWhereInput = {};

    if (itemId) where.itemId = itemId;
    if (type) where.type = type;
    if (userId) where.userId = userId;

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }

    const [movements, total] = await Promise.all([
      this.prisma.stockMovement.findMany({
        where,
        include: {
          item: {
            select: {
              id: true,
              sku: true,
              name: true,
              unit: true,
            },
          },
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.stockMovement.count({ where }),
    ]);

    return {
      data: movements,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: number) {
    const movement = await this.prisma.stockMovement.findUnique({
      where: { id },
      include: {
        item: {
          select: {
            id: true,
            sku: true,
            name: true,
            unit: true,
            category: true,
          },
        },
      },
    });

    if (!movement) {
      throw new NotFoundException(`Stock movement with ID ${id} not found`);
    }

    return movement;
  }

  async findByItem(itemId: number, limit: number = 50) {
    // Verify item exists
    const item = await this.prisma.inventoryItem.findUnique({
      where: { id: itemId },
    });

    if (!item) {
      throw new NotFoundException(`Inventory item with ID ${itemId} not found`);
    }

    return this.prisma.stockMovement.findMany({
      where: { itemId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }

  async stockIn(dto: CreateStockMovementDto, user: CurrentUserData) {
    return this.createMovement(dto, MovementType.IN, user);
  }

  async stockOut(dto: CreateStockMovementDto, user: CurrentUserData) {
    // Validate sufficient stock
    const item = await this.prisma.inventoryItem.findUnique({
      where: { id: dto.itemId },
    });

    if (!item) {
      throw new NotFoundException(
        `Inventory item with ID ${dto.itemId} not found`,
      );
    }

    if (item.quantity < dto.quantity) {
      throw new BadRequestException(
        `Insufficient stock. Available: ${item.quantity} ${item.unit}, Requested: ${dto.quantity} ${item.unit}`,
      );
    }

    return this.createMovement(
      { ...dto, type: MovementType.OUT },
      MovementType.OUT,
      user,
    );
  }

  async recordWaste(dto: CreateStockMovementDto, user: CurrentUserData) {
    // Validate sufficient stock
    const item = await this.prisma.inventoryItem.findUnique({
      where: { id: dto.itemId },
    });

    if (!item) {
      throw new NotFoundException(
        `Inventory item with ID ${dto.itemId} not found`,
      );
    }

    if (item.quantity < dto.quantity) {
      throw new BadRequestException(
        `Insufficient stock. Available: ${item.quantity} ${item.unit}, Waste: ${dto.quantity} ${item.unit}`,
      );
    }

    return this.createMovement(
      { ...dto, type: MovementType.WASTE },
      MovementType.WASTE,
      user,
    );
  }

  async adjust(dto: StockAdjustmentDto, user: CurrentUserData) {
    const item = await this.prisma.inventoryItem.findUnique({
      where: { id: dto.itemId },
    });

    if (!item) {
      throw new NotFoundException(
        `Inventory item with ID ${dto.itemId} not found`,
      );
    }

    const previousQty = item.quantity;
    const quantityChange = dto.newQuantity - previousQty;

    // Update item quantity
    const [updatedItem, movement] = await this.prisma.$transaction([
      this.prisma.inventoryItem.update({
        where: { id: dto.itemId },
        data: {
          quantity: dto.newQuantity,
          status:
            dto.newQuantity <= 0
              ? ItemStatus.OUT_OF_STOCK
              : dto.newQuantity <= item.minStock
                ? ItemStatus.ACTIVE
                : ItemStatus.ACTIVE,
        },
      }),
      this.prisma.stockMovement.create({
        data: {
          movementId: this.generateMovementId(),
          itemId: dto.itemId,
          type: MovementType.ADJUST,
          quantity: quantityChange,
          previousQty,
          newQty: dto.newQuantity,
          reason: dto.reason,
          notes: dto.notes,
          userId: user.id,
          userName: user.name,
        },
      }),
    ]);

    return {
      item: updatedItem,
      movement,
    };
  }

  private async createMovement(
    dto: CreateStockMovementDto,
    type: MovementType,
    user: CurrentUserData,
  ) {
    const item = await this.prisma.inventoryItem.findUnique({
      where: { id: dto.itemId },
    });

    if (!item) {
      throw new NotFoundException(
        `Inventory item with ID ${dto.itemId} not found`,
      );
    }

    const previousQty = item.quantity;
    let newQty: number;

    switch (type) {
      case MovementType.IN:
        newQty = previousQty + dto.quantity;
        break;
      case MovementType.OUT:
      case MovementType.WASTE:
        newQty = previousQty - dto.quantity;
        break;
      default:
        newQty = previousQty + dto.quantity;
    }

    const totalCost = dto.unitCost ? dto.unitCost * dto.quantity : null;

    // Update item and create movement in transaction
    const [updatedItem, movement] = await this.prisma.$transaction([
      this.prisma.inventoryItem.update({
        where: { id: dto.itemId },
        data: {
          quantity: newQty,
          lastRestocked: type === MovementType.IN ? new Date() : undefined,
          status:
            newQty <= 0
              ? ItemStatus.OUT_OF_STOCK
              : newQty <= item.minStock
                ? ItemStatus.ACTIVE
                : ItemStatus.ACTIVE,
          // Update average cost if this is a stock-in with cost
          averageCost:
            type === MovementType.IN && dto.unitCost
              ? (item.averageCost || item.costPrice) * 0.7 + dto.unitCost * 0.3
              : undefined,
        },
        include: {
          category: true,
          supplier: true,
        },
      }),
      this.prisma.stockMovement.create({
        data: {
          movementId: this.generateMovementId(),
          itemId: dto.itemId,
          type,
          quantity: type === MovementType.IN ? dto.quantity : -dto.quantity,
          previousQty,
          newQty,
          unitCost: dto.unitCost,
          totalCost,
          reason: dto.reason,
          reference: dto.reference,
          notes: dto.notes,
          userId: user.id,
          userName: user.name,
        },
      }),
    ]);

    return {
      item: updatedItem,
      movement,
    };
  }

  async getMovementSummary(startDate?: Date, endDate?: Date) {
    const where: Prisma.StockMovementWhereInput = {};

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = startDate;
      if (endDate) where.createdAt.lte = endDate;
    }

    const movements = await this.prisma.stockMovement.groupBy({
      by: ['type'],
      where,
      _count: true,
      _sum: {
        quantity: true,
        totalCost: true,
      },
    });

    return movements.map((m) => ({
      type: m.type,
      count: m._count,
      totalQuantity: m._sum.quantity,
      totalCost: m._sum.totalCost,
    }));
  }
}
