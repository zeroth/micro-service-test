const express = require('express');
const { Product, Category } = require('../models');
const logger = require('../utils/logger');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 10, categoryId, search } = req.query;
    const offset = (page - 1) * limit;
    
    const where = { isActive: true };
    if (categoryId) where.categoryId = categoryId;
    if (search) {
      const { Op } = require('sequelize');
      where.name = { [Op.iLike]: `%${search}%` };
    }
    
    const { count, rows } = await Product.findAndCountAll({
      where,
      include: [{ model: Category, attributes: ['id', 'name'] }],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['createdAt', 'DESC']]
    });
    
    res.json({
      data: rows,
      pagination: {
        total: count,
        page: parseInt(page),
        pages: Math.ceil(count / limit)
      }
    });
  } catch (error) {
    logger.error('Error fetching products:', error);
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id, {
      include: [{ model: Category, attributes: ['id', 'name'] }]
    });
    
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    
    res.json(product);
  } catch (error) {
    logger.error('Error fetching product:', error);
    res.status(500).json({ error: 'Failed to fetch product' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { name, description, price, stock, sku, categoryId } = req.body;
    
    // Validate category exists if categoryId is provided
    if (categoryId) {
      const category = await Category.findByPk(categoryId);
      if (!category) {
        return res.status(400).json({ error: 'Invalid category ID. Category does not exist.' });
      }
    }
    
    const productData = {
      name,
      description,
      price,
      stock,
      sku,
      createdBy: req.userId || req.clientId
    };
    
    // Only add categoryId if it's provided
    if (categoryId) {
      productData.categoryId = categoryId;
    }
    
    const product = await Product.create(productData);
    
    res.status(201).json(product);
  } catch (error) {
    logger.error('Error creating product:', error);
    if (error.name === 'SequelizeUniqueConstraintError') {
      res.status(409).json({ error: 'Product with this SKU already exists' });
    } else if (error.name === 'SequelizeForeignKeyConstraintError') {
      res.status(400).json({ error: 'Invalid category ID provided' });
    } else if (error.name === 'SequelizeValidationError') {
      res.status(400).json({ error: 'Validation error', details: error.errors.map(e => e.message) });
    } else {
      res.status(500).json({ error: 'Failed to create product' });
    }
  }
});

router.put('/:id', async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id);
    
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    
    const { name, description, price, stock, sku, categoryId, isActive } = req.body;
    
    // Validate category exists if categoryId is provided
    if (categoryId !== undefined && categoryId !== null) {
      const category = await Category.findByPk(categoryId);
      if (!category) {
        return res.status(400).json({ error: 'Invalid category ID. Category does not exist.' });
      }
    }
    
    const updateData = {
      name,
      description,
      price,
      stock,
      sku,
      categoryId,
      isActive,
      updatedBy: req.userId || req.clientId
    };
    
    await product.update(updateData);
    
    res.json(product);
  } catch (error) {
    logger.error('Error updating product:', error);
    if (error.name === 'SequelizeUniqueConstraintError') {
      res.status(409).json({ error: 'Product with this SKU already exists' });
    } else if (error.name === 'SequelizeForeignKeyConstraintError') {
      res.status(400).json({ error: 'Invalid category ID provided' });
    } else if (error.name === 'SequelizeValidationError') {
      res.status(400).json({ error: 'Validation error', details: error.errors.map(e => e.message) });
    } else {
      res.status(500).json({ error: 'Failed to update product' });
    }
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id);
    
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    
    await product.update({ isActive: false, updatedBy: req.userId || req.clientId });
    
    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    logger.error('Error deleting product:', error);
    res.status(500).json({ error: 'Failed to delete product' });
  }
});

router.get('/categories', async (req, res) => {
  try {
    const categories = await Category.findAll({
      where: { isActive: true },
      order: [['name', 'ASC']]
    });
    
    res.json(categories);
  } catch (error) {
    logger.error('Error fetching categories:', error);
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

router.post('/categories', async (req, res) => {
  try {
    const { name, description } = req.body;
    
    const category = await Category.create({ name, description });
    
    res.status(201).json(category);
  } catch (error) {
    logger.error('Error creating category:', error);
    if (error.name === 'SequelizeUniqueConstraintError') {
      res.status(409).json({ error: 'Category with this name already exists' });
    } else {
      res.status(500).json({ error: 'Failed to create category' });
    }
  }
});

module.exports = router;