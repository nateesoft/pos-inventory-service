import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Prisma, MovementType } from '@prisma/client';

export interface DateRangeDto {
  startDate?: string;
  endDate?: string;
}

@Injectable()
export class ReportsService {
  constructor(private prisma: PrismaService) {}

  // รายงานการใช้วัตถุดิบ
  async getUsageReport(query: DateRangeDto) {
    const where: Prisma.StockMovementWhereInput = {
      type: { in: [MovementType.OUT, MovementType.WASTE] },
    };

    if (query.startDate || query.endDate) {
      where.createdAt = {};
      if (query.startDate) where.createdAt.gte = new Date(query.startDate);
      if (query.endDate) {
        const endDate = new Date(query.endDate);
        endDate.setHours(23, 59, 59, 999);
        where.createdAt.lte = endDate;
      }
    }

    // Get movements grouped by item
    const movements = await this.prisma.stockMovement.findMany({
      where,
      include: {
        item: {
          select: {
            id: true,
            sku: true,
            name: true,
            unit: true,
            costPrice: true,
            category: {
              select: { id: true, name: true },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Group by item
    const usageByItem = new Map<number, {
      item: any;
      totalUsed: number;
      totalWaste: number;
      totalCost: number;
      movements: any[];
    }>();

    movements.forEach((m) => {
      if (!usageByItem.has(m.itemId)) {
        usageByItem.set(m.itemId, {
          item: m.item,
          totalUsed: 0,
          totalWaste: 0,
          totalCost: 0,
          movements: [],
        });
      }
      const entry = usageByItem.get(m.itemId)!;
      const absQuantity = Math.abs(m.quantity);

      if (m.type === MovementType.OUT) {
        entry.totalUsed += absQuantity;
      } else if (m.type === MovementType.WASTE) {
        entry.totalWaste += absQuantity;
      }

      entry.totalCost += absQuantity * (m.item?.costPrice || 0);
      entry.movements.push({
        id: m.id,
        type: m.type,
        quantity: m.quantity,
        reason: m.reason,
        reference: m.reference,
        createdAt: m.createdAt,
      });
    });

    // Convert to array and sort by total usage
    const usageData = Array.from(usageByItem.values())
      .sort((a, b) => (b.totalUsed + b.totalWaste) - (a.totalUsed + a.totalWaste));

    // Summary
    const summary = {
      totalItems: usageData.length,
      totalUsed: usageData.reduce((sum, d) => sum + d.totalUsed, 0),
      totalWaste: usageData.reduce((sum, d) => sum + d.totalWaste, 0),
      totalCost: usageData.reduce((sum, d) => sum + d.totalCost, 0),
    };

    // Daily usage trend
    const dailyUsage = await this.getDailyUsageTrend(query);

    return {
      summary,
      byItem: usageData.map(d => ({
        ...d,
        movements: d.movements.slice(0, 10), // Limit movements per item
      })),
      dailyTrend: dailyUsage,
    };
  }

  private async getDailyUsageTrend(query: DateRangeDto) {
    const where: Prisma.StockMovementWhereInput = {
      type: { in: [MovementType.OUT, MovementType.WASTE] },
    };

    if (query.startDate || query.endDate) {
      where.createdAt = {};
      if (query.startDate) where.createdAt.gte = new Date(query.startDate);
      if (query.endDate) {
        const endDate = new Date(query.endDate);
        endDate.setHours(23, 59, 59, 999);
        where.createdAt.lte = endDate;
      }
    }

    const movements = await this.prisma.stockMovement.findMany({
      where,
      include: {
        item: { select: { costPrice: true } },
      },
      orderBy: { createdAt: 'asc' },
    });

    // Group by date
    const dailyMap = new Map<string, { used: number; waste: number; cost: number }>();

    movements.forEach((m) => {
      const date = m.createdAt.toISOString().split('T')[0];
      if (!dailyMap.has(date)) {
        dailyMap.set(date, { used: 0, waste: 0, cost: 0 });
      }
      const entry = dailyMap.get(date)!;
      const absQuantity = Math.abs(m.quantity);

      if (m.type === MovementType.OUT) {
        entry.used += absQuantity;
      } else {
        entry.waste += absQuantity;
      }
      entry.cost += absQuantity * (m.item?.costPrice || 0);
    });

    return Array.from(dailyMap.entries()).map(([date, data]) => ({
      date,
      ...data,
    }));
  }

  // รายงานต้นทุน
  async getCostReport(query: DateRangeDto) {
    const where: Prisma.StockMovementWhereInput = {};

    if (query.startDate || query.endDate) {
      where.createdAt = {};
      if (query.startDate) where.createdAt.gte = new Date(query.startDate);
      if (query.endDate) {
        const endDate = new Date(query.endDate);
        endDate.setHours(23, 59, 59, 999);
        where.createdAt.lte = endDate;
      }
    }

    // Get all movements with cost info
    const movements = await this.prisma.stockMovement.findMany({
      where,
      include: {
        item: {
          select: {
            id: true,
            sku: true,
            name: true,
            unit: true,
            costPrice: true,
            category: {
              select: { id: true, name: true },
            },
          },
        },
      },
    });

    // Calculate cost by type
    const costByType = {
      purchased: 0,
      used: 0,
      wasted: 0,
    };

    movements.forEach((m) => {
      const cost = Math.abs(m.quantity) * (m.item?.costPrice || 0);
      if (m.type === MovementType.IN) {
        costByType.purchased += cost;
      } else if (m.type === MovementType.OUT) {
        costByType.used += cost;
      } else if (m.type === MovementType.WASTE) {
        costByType.wasted += cost;
      }
    });

    // Cost by category
    const costByCategory = new Map<string, { categoryId: number; name: string; cost: number }>();

    movements
      .filter((m) => m.type === MovementType.OUT || m.type === MovementType.WASTE)
      .forEach((m) => {
        const categoryName = m.item?.category?.name || 'ไม่ระบุ';
        const categoryId = m.item?.category?.id || 0;

        if (!costByCategory.has(categoryName)) {
          costByCategory.set(categoryName, { categoryId, name: categoryName, cost: 0 });
        }

        const entry = costByCategory.get(categoryName)!;
        entry.cost += Math.abs(m.quantity) * (m.item?.costPrice || 0);
      });

    // Current inventory value
    const inventoryItems = await this.prisma.inventoryItem.findMany({
      select: {
        quantity: true,
        costPrice: true,
      },
    });

    const currentInventoryValue = inventoryItems.reduce(
      (sum, item) => sum + (item.quantity * item.costPrice),
      0
    );

    // Daily cost trend
    const dailyCost = await this.getDailyCostTrend(query);

    return {
      summary: {
        totalPurchased: costByType.purchased,
        totalUsed: costByType.used,
        totalWasted: costByType.wasted,
        currentInventoryValue,
        wastePercentage: costByType.used > 0
          ? ((costByType.wasted / (costByType.used + costByType.wasted)) * 100).toFixed(2)
          : '0',
      },
      byCategory: Array.from(costByCategory.values()).sort((a, b) => b.cost - a.cost),
      dailyTrend: dailyCost,
    };
  }

  private async getDailyCostTrend(query: DateRangeDto) {
    const where: Prisma.StockMovementWhereInput = {};

    if (query.startDate || query.endDate) {
      where.createdAt = {};
      if (query.startDate) where.createdAt.gte = new Date(query.startDate);
      if (query.endDate) {
        const endDate = new Date(query.endDate);
        endDate.setHours(23, 59, 59, 999);
        where.createdAt.lte = endDate;
      }
    }

    const movements = await this.prisma.stockMovement.findMany({
      where,
      include: {
        item: { select: { costPrice: true } },
      },
      orderBy: { createdAt: 'asc' },
    });

    const dailyMap = new Map<string, { purchased: number; used: number; wasted: number }>();

    movements.forEach((m) => {
      const date = m.createdAt.toISOString().split('T')[0];
      if (!dailyMap.has(date)) {
        dailyMap.set(date, { purchased: 0, used: 0, wasted: 0 });
      }
      const entry = dailyMap.get(date)!;
      const cost = Math.abs(m.quantity) * (m.item?.costPrice || 0);

      if (m.type === MovementType.IN) {
        entry.purchased += cost;
      } else if (m.type === MovementType.OUT) {
        entry.used += cost;
      } else if (m.type === MovementType.WASTE) {
        entry.wasted += cost;
      }
    });

    return Array.from(dailyMap.entries()).map(([date, data]) => ({
      date,
      ...data,
    }));
  }

  // รายงานสต็อค
  async getStockReport() {
    // Get all inventory items with category info
    const items = await this.prisma.inventoryItem.findMany({
      include: {
        category: {
          select: { id: true, name: true, color: true },
        },
        supplier: {
          select: { id: true, name: true },
        },
      },
      orderBy: { name: 'asc' },
    });

    // Summary
    const summary = {
      totalItems: items.length,
      totalValue: items.reduce((sum, i) => sum + (i.quantity * i.costPrice), 0),
      lowStockCount: items.filter((i) => i.quantity <= i.minStock && i.quantity > 0).length,
      outOfStockCount: items.filter((i) => i.quantity <= 0).length,
      activeCount: items.filter((i) => i.quantity > i.minStock).length,
    };

    // Group by category
    const byCategory = new Map<string, {
      categoryId: number;
      name: string;
      color: string;
      itemCount: number;
      totalValue: number;
      items: any[];
    }>();

    items.forEach((item) => {
      const categoryName = item.category?.name || 'ไม่ระบุ';
      const categoryId = item.category?.id || 0;
      const color = item.category?.color || '#6B7280';

      if (!byCategory.has(categoryName)) {
        byCategory.set(categoryName, {
          categoryId,
          name: categoryName,
          color,
          itemCount: 0,
          totalValue: 0,
          items: [],
        });
      }

      const entry = byCategory.get(categoryName)!;
      entry.itemCount++;
      entry.totalValue += item.quantity * item.costPrice;
      entry.items.push({
        id: item.id,
        sku: item.sku,
        name: item.name,
        quantity: item.quantity,
        unit: item.unit,
        minStock: item.minStock,
        costPrice: item.costPrice,
        value: item.quantity * item.costPrice,
        status: item.quantity <= 0 ? 'OUT_OF_STOCK' : item.quantity <= item.minStock ? 'LOW_STOCK' : 'ACTIVE',
      });
    });

    // Low stock items
    const lowStockItems = items
      .filter((i) => i.quantity <= i.minStock && i.quantity > 0)
      .map((i) => ({
        id: i.id,
        sku: i.sku,
        name: i.name,
        quantity: i.quantity,
        unit: i.unit,
        minStock: i.minStock,
        category: i.category?.name,
      }));

    // Out of stock items
    const outOfStockItems = items
      .filter((i) => i.quantity <= 0)
      .map((i) => ({
        id: i.id,
        sku: i.sku,
        name: i.name,
        quantity: i.quantity,
        unit: i.unit,
        minStock: i.minStock,
        category: i.category?.name,
      }));

    // Expiring soon (within 7 days)
    const sevenDaysFromNow = new Date();
    sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7);

    const expiringItems = items
      .filter((i) => i.expiryDate && new Date(i.expiryDate) <= sevenDaysFromNow)
      .map((i) => ({
        id: i.id,
        sku: i.sku,
        name: i.name,
        quantity: i.quantity,
        unit: i.unit,
        expiryDate: i.expiryDate,
        daysUntilExpiry: Math.ceil(
          (new Date(i.expiryDate!).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
        ),
      }));

    return {
      summary,
      byCategory: Array.from(byCategory.values()).sort((a, b) => b.totalValue - a.totalValue),
      alerts: {
        lowStock: lowStockItems,
        outOfStock: outOfStockItems,
        expiring: expiringItems,
      },
    };
  }
}
