import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool, { schema: 'pos_inventory' });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('🌱 Starting seed...');

  // Create Categories
  const categories = await Promise.all([
    prisma.category.upsert({
      where: { name: 'เนื้อสัตว์' },
      update: {},
      create: {
        name: 'เนื้อสัตว์',
        description: 'วัตถุดิบประเภทเนื้อสัตว์',
        color: '#EF4444',
        icon: 'meat',
        sortOrder: 1,
      },
    }),
    prisma.category.upsert({
      where: { name: 'ผัก' },
      update: {},
      create: {
        name: 'ผัก',
        description: 'วัตถุดิบประเภทผัก',
        color: '#22C55E',
        icon: 'vegetable',
        sortOrder: 2,
      },
    }),
    prisma.category.upsert({
      where: { name: 'เครื่องปรุง' },
      update: {},
      create: {
        name: 'เครื่องปรุง',
        description: 'เครื่องปรุงรส ซอส น้ำมัน',
        color: '#F59E0B',
        icon: 'seasoning',
        sortOrder: 3,
      },
    }),
    prisma.category.upsert({
      where: { name: 'แป้ง/เส้น' },
      update: {},
      create: {
        name: 'แป้ง/เส้น',
        description: 'แป้ง เส้นก๋วยเตี๋ยว พาสต้า',
        color: '#8B5CF6',
        icon: 'noodle',
        sortOrder: 4,
      },
    }),
    prisma.category.upsert({
      where: { name: 'เครื่องดื่ม' },
      update: {},
      create: {
        name: 'เครื่องดื่ม',
        description: 'วัตถุดิบสำหรับเครื่องดื่ม',
        color: '#06B6D4',
        icon: 'drink',
        sortOrder: 5,
      },
    }),
  ]);

  console.log(`✅ Created ${categories.length} categories`);

  // Create Suppliers
  const suppliers = await Promise.all([
    prisma.supplier.upsert({
      where: { supplierId: 'SUP-001' },
      update: {},
      create: {
        supplierId: 'SUP-001',
        name: 'บริษัท อาหารสด จำกัด',
        contact: 'คุณสมชาย',
        email: 'somchai@freshfood.co.th',
        phone: '02-123-4567',
        address: '123 ถ.สุขุมวิท กรุงเทพฯ',
        rating: 4.5,
        notes: 'ส่งของตรงเวลา คุณภาพดี',
      },
    }),
    prisma.supplier.upsert({
      where: { supplierId: 'SUP-002' },
      update: {},
      create: {
        supplierId: 'SUP-002',
        name: 'ฟาร์มผักออร์แกนิค',
        contact: 'คุณสมศรี',
        email: 'somsri@organicfarm.com',
        phone: '081-234-5678',
        address: '456 อ.ปากช่อง นครราชสีมา',
        rating: 4.8,
        notes: 'ผักสดจากฟาร์มโดยตรง',
      },
    }),
    prisma.supplier.upsert({
      where: { supplierId: 'SUP-003' },
      update: {},
      create: {
        supplierId: 'SUP-003',
        name: 'ห้างหุ้นส่วน เครื่องปรุงไทย',
        contact: 'คุณวิชัย',
        email: 'wichai@thaiseasoning.com',
        phone: '02-987-6543',
        address: '789 ถ.เจริญกรุง กรุงเทพฯ',
        rating: 4.2,
      },
    }),
  ]);

  console.log(`✅ Created ${suppliers.length} suppliers`);

  // Create Inventory Items
  const items = await Promise.all([
    // เนื้อสัตว์
    prisma.inventoryItem.upsert({
      where: { sku: 'INV-PORK-001' },
      update: {},
      create: {
        sku: 'INV-PORK-001',
        name: 'หมูสับ',
        description: 'หมูสับสดคุณภาพดี',
        categoryId: categories[0].id,
        supplierId: suppliers[0].id,
        quantity: 50,
        unit: 'kg',
        minStock: 10,
        maxStock: 100,
        costPrice: 150,
        sellingPrice: 180,
        isPerishable: true,
        expiryDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
        lastRestocked: new Date(),
      },
    }),
    prisma.inventoryItem.upsert({
      where: { sku: 'INV-CHKN-001' },
      update: {},
      create: {
        sku: 'INV-CHKN-001',
        name: 'อกไก่',
        description: 'อกไก่สดไม่มีหนัง',
        categoryId: categories[0].id,
        supplierId: suppliers[0].id,
        quantity: 30,
        unit: 'kg',
        minStock: 5,
        maxStock: 80,
        costPrice: 120,
        sellingPrice: 150,
        isPerishable: true,
        expiryDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), // 5 days
        lastRestocked: new Date(),
      },
    }),
    prisma.inventoryItem.upsert({
      where: { sku: 'INV-BEEF-001' },
      update: {},
      create: {
        sku: 'INV-BEEF-001',
        name: 'เนื้อวัวสไลด์',
        description: 'เนื้อวัวสไลด์บาง สำหรับผัด',
        categoryId: categories[0].id,
        supplierId: suppliers[0].id,
        quantity: 20,
        unit: 'kg',
        minStock: 5,
        maxStock: 50,
        costPrice: 350,
        sellingPrice: 420,
        isPerishable: true,
        expiryDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
        lastRestocked: new Date(),
      },
    }),

    // ผัก
    prisma.inventoryItem.upsert({
      where: { sku: 'INV-VEG-001' },
      update: {},
      create: {
        sku: 'INV-VEG-001',
        name: 'ผักคะน้า',
        description: 'ผักคะน้าสดจากฟาร์ม',
        categoryId: categories[1].id,
        supplierId: suppliers[1].id,
        quantity: 25,
        unit: 'kg',
        minStock: 5,
        maxStock: 50,
        costPrice: 40,
        sellingPrice: 55,
        isPerishable: true,
        expiryDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
        lastRestocked: new Date(),
      },
    }),
    prisma.inventoryItem.upsert({
      where: { sku: 'INV-VEG-002' },
      update: {},
      create: {
        sku: 'INV-VEG-002',
        name: 'ถั่วงอก',
        description: 'ถั่วงอกสด',
        categoryId: categories[1].id,
        supplierId: suppliers[1].id,
        quantity: 15,
        unit: 'kg',
        minStock: 3,
        maxStock: 30,
        costPrice: 25,
        sellingPrice: 35,
        isPerishable: true,
        expiryDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
        lastRestocked: new Date(),
      },
    }),
    prisma.inventoryItem.upsert({
      where: { sku: 'INV-VEG-003' },
      update: {},
      create: {
        sku: 'INV-VEG-003',
        name: 'หอมใหญ่',
        description: 'หอมใหญ่',
        categoryId: categories[1].id,
        supplierId: suppliers[1].id,
        quantity: 20,
        unit: 'kg',
        minStock: 5,
        maxStock: 40,
        costPrice: 45,
        sellingPrice: 60,
        isPerishable: true,
        expiryDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        lastRestocked: new Date(),
      },
    }),

    // เครื่องปรุง
    prisma.inventoryItem.upsert({
      where: { sku: 'INV-SEAS-001' },
      update: {},
      create: {
        sku: 'INV-SEAS-001',
        name: 'น้ำมันพืช',
        description: 'น้ำมันพืชสำหรับทอด',
        categoryId: categories[2].id,
        supplierId: suppliers[2].id,
        quantity: 50,
        unit: 'ลิตร',
        minStock: 10,
        maxStock: 100,
        costPrice: 45,
        sellingPrice: 55,
        isPerishable: false,
        lastRestocked: new Date(),
      },
    }),
    prisma.inventoryItem.upsert({
      where: { sku: 'INV-SEAS-002' },
      update: {},
      create: {
        sku: 'INV-SEAS-002',
        name: 'ซีอิ๊วขาว',
        description: 'ซีอิ๊วขาวตราภูเขาทอง',
        categoryId: categories[2].id,
        supplierId: suppliers[2].id,
        quantity: 30,
        unit: 'ขวด',
        minStock: 5,
        maxStock: 60,
        costPrice: 35,
        sellingPrice: 45,
        isPerishable: false,
        lastRestocked: new Date(),
      },
    }),
    prisma.inventoryItem.upsert({
      where: { sku: 'INV-SEAS-003' },
      update: {},
      create: {
        sku: 'INV-SEAS-003',
        name: 'น้ำปลา',
        description: 'น้ำปลาตราปลาหมึก',
        categoryId: categories[2].id,
        supplierId: suppliers[2].id,
        quantity: 25,
        unit: 'ขวด',
        minStock: 5,
        maxStock: 50,
        costPrice: 30,
        sellingPrice: 40,
        isPerishable: false,
        lastRestocked: new Date(),
      },
    }),

    // แป้ง/เส้น
    prisma.inventoryItem.upsert({
      where: { sku: 'INV-NDL-001' },
      update: {},
      create: {
        sku: 'INV-NDL-001',
        name: 'เส้นใหญ่',
        description: 'เส้นใหญ่สด สำหรับผัดซีอิ๊ว',
        categoryId: categories[3].id,
        supplierId: suppliers[0].id,
        quantity: 40,
        unit: 'kg',
        minStock: 10,
        maxStock: 80,
        costPrice: 35,
        sellingPrice: 45,
        isPerishable: true,
        expiryDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
        lastRestocked: new Date(),
      },
    }),
    prisma.inventoryItem.upsert({
      where: { sku: 'INV-NDL-002' },
      update: {},
      create: {
        sku: 'INV-NDL-002',
        name: 'ข้าว',
        description: 'ข้าวหอมมะลิ',
        categoryId: categories[3].id,
        supplierId: suppliers[2].id,
        quantity: 100,
        unit: 'kg',
        minStock: 20,
        maxStock: 200,
        costPrice: 42,
        sellingPrice: 50,
        isPerishable: false,
        lastRestocked: new Date(),
      },
    }),

    // เครื่องดื่ม
    prisma.inventoryItem.upsert({
      where: { sku: 'INV-BEV-001' },
      update: {},
      create: {
        sku: 'INV-BEV-001',
        name: 'นมสด',
        description: 'นมสดพร้อมดื่ม',
        categoryId: categories[4].id,
        supplierId: suppliers[0].id,
        quantity: 50,
        unit: 'ลิตร',
        minStock: 10,
        maxStock: 100,
        costPrice: 38,
        sellingPrice: 48,
        isPerishable: true,
        expiryDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        lastRestocked: new Date(),
      },
    }),
  ]);

  console.log(`✅ Created ${items.length} inventory items`);

  console.log('🎉 Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
