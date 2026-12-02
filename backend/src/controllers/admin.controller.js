const adminAuth = require('../services/admin-auth.service');
const adminService = require('../services/admin.service');

function login(req, res) {
  res.json(adminAuth.signIn(req.validated.body));
}

async function overview(req, res) {
  res.json(await adminService.getOverview());
}

async function listProducts(req, res) {
  res.json(await adminService.listProducts(req.validated.query));
}

async function createProduct(req, res) {
  res.status(201).json(await adminService.createProduct(req.validated.body));
}

async function updateProduct(req, res) {
  res.json(await adminService.updateProduct(req.validated.params.id, req.validated.body));
}

async function deleteProduct(req, res) {
  await adminService.deleteProduct(req.validated.params.id);
  res.status(204).end();
}

async function listOrders(req, res) {
  res.json(await adminService.listOrders(req.validated.query));
}

async function cancelOrder(req, res) {
  res.json(await adminService.cancelOrder(req.validated.params.id));
}

async function advanceOrder(req, res) {
  res.json(await adminService.advanceOrder(req.validated.params.id));
}

async function listCustomers(req, res) {
  res.json(await adminService.listCustomers(req.validated.query));
}

module.exports = {
  login,
  overview,
  listProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  listOrders,
  cancelOrder,
  advanceOrder,
  listCustomers,
};
