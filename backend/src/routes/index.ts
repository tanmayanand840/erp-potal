import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticate, allow } from '../middleware/auth.js';
import { login } from '../controllers/auth.controller.js';
import { getDashboard } from '../controllers/dashboard.controller.js';
import * as customers from '../controllers/customer.controller.js';
import * as products from '../controllers/product.controller.js';
import * as inventory from '../controllers/inventory.controller.js';
import * as challans from '../controllers/challan.controller.js';
import { listUsers } from '../controllers/user.controller.js';
const router = Router();
router.post('/auth/login', login);
router.use(authenticate);
router.get('/dashboard', getDashboard);
router
  .route('/customers')
  .get(customers.listCustomers)
  .post(allow(Role.ADMIN, Role.SALES, Role.ACCOUNTS), customers.createCustomer);
router
  .route('/customers/:id')
  .get(customers.getCustomer)
  .put(allow(Role.ADMIN, Role.SALES, Role.ACCOUNTS), customers.updateCustomer);
router
  .route('/customers/:id/followups')
  .get(customers.listFollowUps)
  .post(allow(Role.ADMIN, Role.SALES, Role.ACCOUNTS), customers.createFollowUp);
router
  .route('/products')
  .get(products.listProducts)
  .post(allow(Role.ADMIN, Role.WAREHOUSE), products.createProduct);
router
  .route('/products/:id')
  .get(products.getProduct)
  .put(allow(Role.ADMIN, Role.WAREHOUSE), products.updateProduct);
router.get('/inventory', allow(Role.ADMIN, Role.WAREHOUSE), inventory.getInventory);
router.get('/inventory/movements', allow(Role.ADMIN, Role.WAREHOUSE), inventory.listMovements);
router
  .route('/challans')
  .get(challans.listChallans)
  .post(allow(Role.ADMIN, Role.SALES, Role.ACCOUNTS), challans.create);
router.get('/challans/:id', challans.getChallan);
router.get('/challans/:id/invoice', challans.getInvoice);
router.put('/challans/:id/confirm', allow(Role.ADMIN, Role.SALES, Role.ACCOUNTS), challans.confirm);
router.put('/challans/:id/cancel', allow(Role.ADMIN, Role.SALES, Role.ACCOUNTS), challans.cancel);
router.get('/users', allow(Role.ADMIN), listUsers);
export default router;
