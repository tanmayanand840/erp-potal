import { PrismaClient, CustomerStatus, CustomerType, MovementType, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';
const db = new PrismaClient();
const password = 'Demo@123';
async function main() {
  await db.challanItem.deleteMany();
  await db.challan.deleteMany();
  await db.stockMovement.deleteMany();
  await db.followUp.deleteMany();
  await db.product.deleteMany();
  await db.customer.deleteMany();
  await db.user.deleteMany();
  const hash = await bcrypt.hash(password, 12);
  const users = await Promise.all(
    [
      ['System Administrator', 'admin@erp.com', Role.ADMIN],
      ['Priya Sales', 'sales@erp.com', Role.SALES],
      ['Warehouse Manager', 'warehouse@erp.com', Role.WAREHOUSE],
      ['Accounts Officer', 'accounts@erp.com', Role.ACCOUNTS],
    ].map(([name, email, role]) =>
      db.user.create({ data: { name, email, passwordHash: hash, role: role as Role } })
    )
  );
  const customers = await Promise.all(
    [
      'Aarav Distributors',
      'Bharat Retail',
      'Crescent Traders',
      'Dharma Stores',
      'Evergreen Supplies',
      'Falcon Electronics',
      'Ganesh Wholesale',
      'Horizon Retailers',
      'Indus Enterprises',
      'Jupiter Mart',
    ].map((businessName, i) =>
      db.customer.create({
        data: {
          name: `${businessName} Contact`,
          mobile: `90000000${String(i).padStart(2, '0')}`,
          email: `contact${i + 1}@example.test`,
          businessName,
          customerType:
            i % 3 === 0
              ? CustomerType.DISTRIBUTOR
              : i % 2
                ? CustomerType.WHOLESALE
                : CustomerType.RETAIL,
          address: `${i + 10}, Industrial Area, Bengaluru`,
          status: i < 7 ? CustomerStatus.ACTIVE : CustomerStatus.LEAD,
          followUpDate: new Date(Date.now() + (i + 1) * 86400000),
          notes: 'Seeded demo customer',
        },
      })
    )
  );
  const products = await Promise.all(
    [
      'Laptop Pro 14',
      'Wireless Mouse',
      'Mechanical Keyboard',
      '27-inch Monitor',
      'USB-C Hub',
      'Webcam HD',
      'Office Chair',
      'Laser Printer',
      'Ethernet Cable',
      'SSD 1TB',
      'Power Bank',
      'Barcode Scanner',
      'Thermal Paper',
      'Router AX',
      'Laptop Stand',
    ].map((name, i) =>
      db.product.create({
        data: {
          name,
          sku: `ELC-${String(i + 1).padStart(3, '0')}`,
          category: i < 6 ? 'Electronics' : 'Office Supplies',
          unitPrice: (i + 1) * 500,
          currentStock: i < 3 ? 5 + i : 30 + i * 3,
          minimumStock: 8,
          warehouse: i % 2 ? 'Mumbai' : 'Bengaluru',
        },
      })
    )
  );
  await Promise.all(
    customers.slice(0, 4).map((c, i) =>
      db.followUp.create({
        data: {
          customerId: c.id,
          createdById: users[1].id,
          note: 'Discuss upcoming monthly requirement',
          followUpDate: new Date(Date.now() + (i + 1) * 86400000),
        },
      })
    )
  );
  await Promise.all(
    products.slice(0, 5).map((p, i) =>
      db.stockMovement.create({
        data: {
          productId: p.id,
          quantity: 20 + i,
          type: MovementType.IN,
          reason: 'Opening inventory',
          createdById: users[2].id,
        },
      })
    )
  );
  console.log(`Seeded users and data. Password: ${password}`);
}
main().finally(() => db.$disconnect());
