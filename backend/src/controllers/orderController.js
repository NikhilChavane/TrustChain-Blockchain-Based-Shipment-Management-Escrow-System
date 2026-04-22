import { z } from "zod";
import { prisma } from "../lib/prisma.js";

const createOrderSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().min(1).max(5000),
  priceWei: z.string().regex(/^\d+$/, "priceWei must be a positive integer string"),
  blockchainOrderId: z.string().regex(/^\d+$/, "blockchainOrderId must be numeric string"),
  contractAddress: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
});

export async function createOrder(req, res) {
  try {
    const data = createOrderSchema.parse(req.body);
    if (req.user.role !== "SELLER") {
      return res.status(403).json({ error: "Only sellers can create products" });
    }
    const existing = await prisma.order.findFirst({
      where: {
        blockchainOrderId: data.blockchainOrderId,
        contractAddress: data.contractAddress,
      },
    });
    if (existing) {
      // Idempotency: if the same on-chain orderId is being registered again (common on retries),
      // update metadata and ensure the initial tracking event exists.
      await prisma.order.update({
        where: { id: existing.id },
        data: {
          name: data.name,
          description: data.description,
          priceWei: data.priceWei,
          sellerId: req.user.id,
        },
      });

      const hasCreatedEvent = await prisma.tracking.findFirst({
        where: { orderId: existing.id, status: "ORDER_CREATED" },
      });

      if (!hasCreatedEvent) {
        await prisma.tracking.create({
          data: {
            orderId: existing.id,
            status: "ORDER_CREATED",
            message: "Order created on-chain and registered",
          },
        });
      }

      const fullExisting = await prisma.order.findUnique({
        where: { id: existing.id },
        include: {
          seller: { select: { id: true, email: true, walletAddress: true } },
          trackingEvents: { orderBy: { timestamp: "asc" } },
        },
      });

      return res.status(200).json({ order: fullExisting });
    }
    const order = await prisma.order.create({
      data: {
        name: data.name,
        description: data.description,
        priceWei: data.priceWei,
        sellerId: req.user.id,
        blockchainOrderId: data.blockchainOrderId,
        contractAddress: data.contractAddress,
      },
    });
    await prisma.tracking.create({
      data: {
        orderId: order.id,
        status: "ORDER_CREATED",
        message: "Order created on-chain and registered",
      },
    });
    const full = await prisma.order.findUnique({
      where: { id: order.id },
      include: {
        seller: { select: { id: true, email: true, walletAddress: true } },
        trackingEvents: { orderBy: { timestamp: "asc" } },
      },
    });
    return res.status(201).json({ order: full });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return res.status(400).json({ error: "Validation failed", details: e.flatten() });
    }
    console.error(e);
    return res.status(500).json({ error: "Failed to create order" });
  }
}

export async function listProducts(req, res) {
  const schema = z.object({
    limit: z.coerce.number().int().min(1).max(50).optional().default(10),
    offset: z.coerce.number().int().min(0).optional().default(0),
    search: z.string().trim().optional().default(""),
  });

  const { limit, offset, search } = schema.parse(req.query);

  const where = search
    ? {
        OR: [
          { name: { contains: search, mode: "insensitive" } },
          { description: { contains: search, mode: "insensitive" } },
        ],
      }
    : undefined;

  const [total, orders] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: limit,
      skip: offset,
      include: {
        seller: { select: { id: true, email: true, walletAddress: true } },
        trackingEvents: { orderBy: { timestamp: "asc" } },
      },
    }),
  ]);

  return res.json({ orders, total, limit, offset });
}

export async function sellerOrders(req, res) {
  if (req.user.role !== "SELLER") {
    return res.status(403).json({ error: "Only sellers can access this resource" });
  }

  const schema = z.object({
    limit: z.coerce.number().int().min(1).max(50).optional().default(10),
    offset: z.coerce.number().int().min(0).optional().default(0),
    search: z.string().trim().optional().default(""),
  });

  const { limit, offset, search } = schema.parse(req.query);

  const where = search
    ? {
        sellerId: req.user.id,
        OR: [
          { name: { contains: search, mode: "insensitive" } },
          { description: { contains: search, mode: "insensitive" } },
        ],
      }
    : { sellerId: req.user.id };

  const [total, orders] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: limit,
      skip: offset,
      include: {
        trackingEvents: { orderBy: { timestamp: "asc" } },
      },
    }),
  ]);

  return res.json({ orders, total, limit, offset });
}

export async function getOrderById(req, res) {
  const { id } = req.params;
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      seller: { select: { id: true, email: true, walletAddress: true } },
      trackingEvents: { orderBy: { timestamp: "asc" } },
    },
  });
  if (!order) {
    return res.status(404).json({ error: "Order not found" });
  }
  return res.json({ order });
}

const depositNotifySchema = z.object({
  txHash: z.string().regex(/^0x[a-fA-F0-9]{64}$/),
});

export async function notifyDeposit(req, res) {
  try {
    const { id } = req.params;
    const data = depositNotifySchema.parse(req.body);
    if (req.user.role !== "BUYER") {
      return res.status(403).json({ error: "Only buyers can record deposit" });
    }

    const order = await prisma.order.findUnique({ where: { id } });
    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }

    const alreadyDelivered = await prisma.tracking.findFirst({
      where: { orderId: id, status: "DELIVERY_CONFIRMED" },
    });
    if (alreadyDelivered) {
      return res.status(409).json({ error: "Order is already delivered" });
    }

    const alreadyDeposited = await prisma.tracking.findFirst({
      where: { orderId: id, status: "PAYMENT_DEPOSITED" },
    });
    if (alreadyDeposited) {
      return res.status(409).json({ error: "Payment deposit already recorded" });
    }

    const alreadyShipped = await prisma.tracking.findFirst({
      where: { orderId: id, status: "SHIPPED" },
    });
    if (alreadyShipped) {
      return res.status(409).json({ error: "Order already shipped" });
    }

    await prisma.order.update({
      where: { id },
      data: { depositTxHash: data.txHash },
    });
    await prisma.tracking.create({
      data: {
        orderId: id,
        status: "PAYMENT_DEPOSITED",
        message: `Payment deposited (tx: ${data.txHash.slice(0, 10)}...)`,
      },
    });
    const updated = await prisma.order.findUnique({
      where: { id },
      include: {
        seller: { select: { id: true, email: true, walletAddress: true } },
        trackingEvents: { orderBy: { timestamp: "asc" } },
      },
    });
    return res.json({ order: updated });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return res.status(400).json({ error: "Validation failed", details: e.flatten() });
    }
    console.error(e);
    return res.status(500).json({ error: "Failed to record deposit" });
  }
}

const shipSchema = z.object({
  txHash: z.string().regex(/^0x[a-fA-F0-9]{64}$/).optional(),
});

export async function notifyShipped(req, res) {
  try {
    const { id } = req.params;
    const data = shipSchema.parse(req.body);
    if (req.user.role !== "SELLER") {
      return res.status(403).json({ error: "Only sellers can mark shipped" });
    }
    const order = await prisma.order.findUnique({ where: { id } });
    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }
    if (order.sellerId !== req.user.id) {
      return res.status(403).json({ error: "Not your order" });
    }

    const alreadyDelivered = await prisma.tracking.findFirst({
      where: { orderId: id, status: "DELIVERY_CONFIRMED" },
    });
    if (alreadyDelivered) {
      return res.status(409).json({ error: "Order is already delivered (closed)" });
    }

    const alreadyShipped = await prisma.tracking.findFirst({
      where: { orderId: id, status: "SHIPPED" },
    });
    if (alreadyShipped) {
      return res.status(409).json({ error: "Order already marked as shipped" });
    }

    const depositRecorded = await prisma.tracking.findFirst({
      where: { orderId: id, status: "PAYMENT_DEPOSITED" },
    });
    if (!depositRecorded) {
      return res.status(400).json({ error: "Order must have payment deposited before shipping" });
    }

    await prisma.order.update({
      where: { id },
      data: { shipTxHash: data.txHash || order.shipTxHash },
    });
    await prisma.tracking.create({
      data: {
        orderId: id,
        status: "SHIPPED",
        message: "Seller marked order as shipped",
      },
    });
    const updated = await prisma.order.findUnique({
      where: { id },
      include: {
        seller: { select: { id: true, email: true, walletAddress: true } },
        trackingEvents: { orderBy: { timestamp: "asc" } },
      },
    });
    return res.json({ order: updated });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return res.status(400).json({ error: "Validation failed", details: e.flatten() });
    }
    console.error(e);
    return res.status(500).json({ error: "Failed to update shipment" });
  }
}

const confirmSchema = z.object({
  txHash: z.string().regex(/^0x[a-fA-F0-9]{64}$/).optional(),
});

export async function notifyDelivered(req, res) {
  try {
    const { id } = req.params;
    const data = confirmSchema.parse(req.body);
    if (req.user.role !== "BUYER") {
      return res.status(403).json({ error: "Only buyers can confirm delivery" });
    }
    const order = await prisma.order.findUnique({ where: { id } });
    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }

    const alreadyDelivered = await prisma.tracking.findFirst({
      where: { orderId: id, status: "DELIVERY_CONFIRMED" },
    });
    if (alreadyDelivered) {
      return res.status(409).json({ error: "Order is already delivered (closed)" });
    }

    const shippedRecorded = await prisma.tracking.findFirst({
      where: { orderId: id, status: "SHIPPED" },
    });
    if (!shippedRecorded) {
      return res.status(400).json({ error: "Order must be shipped before confirming delivery" });
    }

    await prisma.order.update({
      where: { id },
      data: { confirmTxHash: data.txHash || order.confirmTxHash },
    });
    await prisma.tracking.create({
      data: {
        orderId: id,
        status: "DELIVERY_CONFIRMED",
        message: "Buyer confirmed delivery; escrow released to seller",
      },
    });
    const updated = await prisma.order.findUnique({
      where: { id },
      include: {
        seller: { select: { id: true, email: true, walletAddress: true } },
        trackingEvents: { orderBy: { timestamp: "asc" } },
      },
    });
    return res.json({ order: updated });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return res.status(400).json({ error: "Validation failed", details: e.flatten() });
    }
    console.error(e);
    return res.status(500).json({ error: "Failed to confirm delivery" });
  }
}
