import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { hashPassword, verifyPassword } from "../utils/password.js";
import { signToken } from "../utils/jwt.js";

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(["BUYER", "SELLER"]),
  walletAddress: z.string().optional().nullable(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function register(req, res) {
  try {
    const data = registerSchema.parse(req.body);
    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) {
      return res.status(409).json({ error: "Email already registered" });
    }
    const passwordHash = await hashPassword(data.password);
    const user = await prisma.user.create({
      data: {
        email: data.email,
        passwordHash,
        role: data.role,
        walletAddress: data.walletAddress || null,
      },
      select: {
        id: true,
        email: true,
        role: true,
        walletAddress: true,
        createdAt: true,
      },
    });
    const token = signToken({
      sub: user.id,
      email: user.email,
      role: user.role,
    });
    return res.status(201).json({ user, token });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return res.status(400).json({ error: "Validation failed", details: e.flatten() });
    }
    console.error(e);
    return res.status(500).json({ error: "Registration failed" });
  }
}

export async function login(req, res) {
  try {
    const data = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email: data.email } });
    if (!user) {
      return res.status(401).json({ error: "Invalid credentials" });
    }
    const ok = await verifyPassword(data.password, user.passwordHash);
    if (!ok) {
      return res.status(401).json({ error: "Invalid credentials" });
    }
    const token = signToken({
      sub: user.id,
      email: user.email,
      role: user.role,
    });
    return res.json({
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        walletAddress: user.walletAddress,
      },
      token,
    });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return res.status(400).json({ error: "Validation failed", details: e.flatten() });
    }
    console.error(e);
    return res.status(500).json({ error: "Login failed" });
  }
}

export async function me(req, res) {
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: {
      id: true,
      email: true,
      role: true,
      walletAddress: true,
      createdAt: true,
    },
  });
  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }
  return res.json({ user });
}

export async function updateWallet(req, res) {
  const schema = z.object({
    walletAddress: z.string().regex(/^0x[a-fA-F0-9]{40}$/, "Invalid Ethereum address"),
  });
  try {
    const { walletAddress } = schema.parse(req.body);
    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: { walletAddress },
      select: { id: true, email: true, role: true, walletAddress: true },
    });
    return res.json({ user });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return res.status(400).json({ error: "Validation failed", details: e.flatten() });
    }
    console.error(e);
    return res.status(500).json({ error: "Update failed" });
  }
}
