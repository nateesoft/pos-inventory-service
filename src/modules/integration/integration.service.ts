import {
  Injectable,
  NotFoundException,
  ConflictException,
  Logger,
  BadRequestException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import { MovementType, ItemStatus } from '@prisma/client';
import { LinkMenuItemDto, DeductStockDto } from './dto';

export interface MenuItem {
  id: number;
  name: string;
  category: string;
  price: number;
  description?: string;
  type?: string;
  isActive?: boolean;
}

// Static menu items for development (when food-ordering service is not available)
const STATIC_MENU_ITEMS: MenuItem[] = [
  { id: 1, name: 'ผัดไทย', category: 'อาหารจานเดียว', price: 60, description: 'ผัดไทยกุ้งสด ใส่ถั่วงอก', type: 'single', isActive: true },
  { id: 2, name: 'ข้าวผัดกุ้ง', category: 'อาหารจานเดียว', price: 70, description: 'ข้าวผัดหอมๆ ใส่กุ้งสด', type: 'single', isActive: true },
  { id: 3, name: 'ต้มยำกุ้ง', category: 'ต้ม/แกง', price: 120, description: 'ต้มยำกุ้งแม่น้ำ รสจัดจ้าน', type: 'single', isActive: true },
  { id: 4, name: 'ส้มตำไทย', category: 'ยำ/สลัด', price: 50, description: 'ส้มตำแบบไทยๆ รสชาติดั้งเดิม', type: 'single', isActive: true },
  { id: 5, name: 'แกงเขียวหวานไก่', category: 'ต้ม/แกง', price: 80, description: 'แกงเขียวหวานไก่ กลิ่นหอมใบมะกรูด', type: 'single', isActive: true },
  { id: 6, name: 'ปลาทอดน้ำปลา', category: 'อาหารจานหลัก', price: 150, description: 'ปลากะพงทอดกรอบราดน้ำปลา', type: 'single', isActive: true },
  { id: 7, name: 'ไอศกรีมกะทิ', category: 'ของหวาน', price: 40, description: 'ไอศกรีมกะทิหอมมัน', type: 'single', isActive: true },
  { id: 8, name: 'น้ำมะนาว', category: 'เครื่องดื่ม', price: 30, description: 'น้ำมะนาวสดชื่น', type: 'single', isActive: true },
  { id: 9, name: 'กะเพราหมูกรอบ', category: 'อาหารจานเดียว', price: 65, description: 'กะเพราหมูกรอบ รสจัดจ้าน', type: 'single', isActive: true },
  { id: 10, name: 'ข้าวมันไก่', category: 'อาหารจานเดียว', price: 55, description: 'ข้าวมันไก่ต้มนุ่ม', type: 'single', isActive: true },
  { id: 11, name: 'ชาไทย', category: 'เครื่องดื่ม', price: 25, description: 'ชาไทยเย็น หวานมัน', type: 'single', isActive: true },
  { id: 12, name: 'ข้าวเหนียวมะม่วง', category: 'ของหวาน', price: 50, description: 'ข้าวเหนียวมะม่วงสุก หอมกะทิ', type: 'single', isActive: true },
];

@Injectable()
export class IntegrationService {
  private readonly logger = new Logger(IntegrationService.name);
  private readonly foodOrderingUrl: string;

  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
  ) {
    this.foodOrderingUrl =
      this.configService.get<string>('FOOD_ORDERING_URL') ||
      'http://localhost:3001';
  }

  private generateMovementId(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `MOV-${timestamp}-${random}`;
  }

  async getMenuItems(): Promise<MenuItem[]> {
    try {
      const response = await fetch(`${this.foodOrderingUrl}/api/menu`);

      if (!response.ok) {
        this.logger.warn('Failed to fetch menu items from food-ordering, using static data');
        return STATIC_MENU_ITEMS;
      }

      return response.json();
    } catch (error) {
      this.logger.warn(`Food-ordering service not available, using static menu data`);
      return STATIC_MENU_ITEMS;
    }
  }

  async getMenuItem(menuItemId: number): Promise<MenuItem | null> {
    try {
      const response = await fetch(
        `${this.foodOrderingUrl}/api/menu/${menuItemId}`,
      );

      if (!response.ok) {
        return null;
      }

      return response.json();
    } catch (error) {
      this.logger.error(`Error fetching menu item ${menuItemId}: ${error}`);
      return null;
    }
  }

  async getAllLinks() {
    return this.prisma.menuItemLink.findMany({
      include: {
        inventoryItem: {
          select: {
            id: true,
            sku: true,
            name: true,
            unit: true,
            quantity: true,
          },
        },
      },
      orderBy: { menuItemId: 'asc' },
    });
  }

  async getLinksByMenuItem(menuItemId: number) {
    return this.prisma.menuItemLink.findMany({
      where: { menuItemId, isActive: true },
      include: {
        inventoryItem: {
          select: {
            id: true,
            sku: true,
            name: true,
            unit: true,
            quantity: true,
          },
        },
      },
    });
  }

  async createLink(dto: LinkMenuItemDto) {
    // Validate inventory item exists
    const inventoryItem = await this.prisma.inventoryItem.findUnique({
      where: { id: dto.inventoryItemId },
    });

    if (!inventoryItem) {
      throw new NotFoundException(
        `Inventory item with ID ${dto.inventoryItemId} not found`,
      );
    }

    // Check if link already exists
    const existingLink = await this.prisma.menuItemLink.findUnique({
      where: {
        inventoryItemId_menuItemId: {
          inventoryItemId: dto.inventoryItemId,
          menuItemId: dto.menuItemId,
        },
      },
    });

    if (existingLink) {
      throw new ConflictException(
        `Link between inventory item ${dto.inventoryItemId} and menu item ${dto.menuItemId} already exists`,
      );
    }

    // Optionally validate menu item exists in food-ordering
    const menuItem = await this.getMenuItem(dto.menuItemId);
    if (!menuItem) {
      this.logger.warn(
        `Menu item ${dto.menuItemId} not found in food-ordering service`,
      );
    }

    return this.prisma.menuItemLink.create({
      data: {
        inventoryItemId: dto.inventoryItemId,
        menuItemId: dto.menuItemId,
        quantityPerUnit: dto.quantityPerUnit || 1,
        isActive: dto.isActive ?? true,
      },
      include: {
        inventoryItem: {
          select: {
            id: true,
            sku: true,
            name: true,
            unit: true,
          },
        },
      },
    });
  }

  async updateLink(id: number, dto: Partial<LinkMenuItemDto>) {
    const link = await this.prisma.menuItemLink.findUnique({
      where: { id },
    });

    if (!link) {
      throw new NotFoundException(`Menu item link with ID ${id} not found`);
    }

    return this.prisma.menuItemLink.update({
      where: { id },
      data: {
        quantityPerUnit: dto.quantityPerUnit,
        isActive: dto.isActive,
      },
      include: {
        inventoryItem: {
          select: {
            id: true,
            sku: true,
            name: true,
            unit: true,
          },
        },
      },
    });
  }

  async deleteLink(id: number) {
    const link = await this.prisma.menuItemLink.findUnique({
      where: { id },
    });

    if (!link) {
      throw new NotFoundException(`Menu item link with ID ${id} not found`);
    }

    return this.prisma.menuItemLink.delete({
      where: { id },
    });
  }

  async deductStockForOrder(dto: DeductStockDto) {
    this.logger.log(`Processing stock deduction for order: ${dto.orderId}`);

    const results: {
      success: boolean;
      menuItemId: number;
      deductions: { inventoryItemId: number; quantity: number; success: boolean; error?: string }[];
    }[] = [];

    for (const orderItem of dto.items) {
      // Get all active links for this menu item
      const links = await this.getLinksByMenuItem(orderItem.menuItemId);

      const deductions: { inventoryItemId: number; quantity: number; success: boolean; error?: string }[] = [];

      for (const link of links) {
        const deductQuantity = link.quantityPerUnit * orderItem.quantity;

        try {
          const item = await this.prisma.inventoryItem.findUnique({
            where: { id: link.inventoryItemId },
          });

          if (!item) {
            deductions.push({
              inventoryItemId: link.inventoryItemId,
              quantity: deductQuantity,
              success: false,
              error: 'Item not found',
            });
            continue;
          }

          if (item.quantity < deductQuantity) {
            this.logger.warn(
              `Insufficient stock for item ${item.sku}: need ${deductQuantity}, have ${item.quantity}`,
            );
            deductions.push({
              inventoryItemId: link.inventoryItemId,
              quantity: deductQuantity,
              success: false,
              error: `Insufficient stock: need ${deductQuantity}, have ${item.quantity}`,
            });
            continue;
          }

          const previousQty = item.quantity;
          const newQty = previousQty - deductQuantity;

          // Update stock and create movement
          await this.prisma.$transaction([
            this.prisma.inventoryItem.update({
              where: { id: link.inventoryItemId },
              data: {
                quantity: newQty,
                status: newQty <= 0 ? ItemStatus.OUT_OF_STOCK : ItemStatus.ACTIVE,
              },
            }),
            this.prisma.stockMovement.create({
              data: {
                movementId: this.generateMovementId(),
                itemId: link.inventoryItemId,
                type: MovementType.OUT,
                quantity: -deductQuantity,
                previousQty,
                newQty,
                reason: `Order: ${dto.orderId}`,
                reference: dto.orderId,
                userId: 0, // System user
                userName: 'System (Order Integration)',
              },
            }),
          ]);

          deductions.push({
            inventoryItemId: link.inventoryItemId,
            quantity: deductQuantity,
            success: true,
          });

          this.logger.log(
            `Deducted ${deductQuantity} from item ${item.sku} for order ${dto.orderId}`,
          );
        } catch (error) {
          this.logger.error(
            `Error deducting stock for item ${link.inventoryItemId}: ${error}`,
          );
          deductions.push({
            inventoryItemId: link.inventoryItemId,
            quantity: deductQuantity,
            success: false,
            error: String(error),
          });
        }
      }

      results.push({
        success: deductions.every((d) => d.success),
        menuItemId: orderItem.menuItemId,
        deductions,
      });
    }

    return {
      orderId: dto.orderId,
      processed: true,
      results,
    };
  }
}
