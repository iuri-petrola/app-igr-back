import { prisma } from "../lib/prisma";

export async function listarMembros() {
  return prisma.usuario.findMany({ orderBy: { nome: "asc" } });
}

export async function buscarMembrosPorNome(nome: string) {
  return prisma.usuario.findMany({
    where: { nome: { contains: nome, mode: "insensitive" } },
    select: { id: true, nome: true },
    orderBy: { nome: "asc" },
    take: 8
  });
}

export async function criarMembro(input: { nome: string; celular: string; email: string | null }) {
  return prisma.usuario.create({ data: input });
}
