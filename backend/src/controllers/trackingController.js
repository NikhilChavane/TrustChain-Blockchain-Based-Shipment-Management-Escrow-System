import { prisma } from "../lib/prisma.js";

export async function getTrackingByOrderId(req, res) {
  const { orderId } = req.params;
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      trackingEvents: { orderBy: { timestamp: "asc" } },
      seller: { select: { id: true, email: true } },
    },
  });
  if (!order) {
    return res.status(404).json({ error: "Order not found" });
  }
  return res.json({
    order: {
      id: order.id,
      name: order.name,
      blockchainOrderId: order.blockchainOrderId,
    },
    events: order.trackingEvents,
  });
}
