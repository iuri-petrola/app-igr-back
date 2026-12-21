import { prisma } from "../lib/prisma";

// Persiste a transicao pela data sem sobrescrever eventos cancelados.
async function atualizarEventosRealizados(id?: number) {
  await prisma.evento.updateMany({
    where: { id, status: "ABERTO", dataEvento: { lte: new Date() } },
    data: { status: "REALIZADO" }
  });
}

export async function listEventosPublicos() {
  await atualizarEventosRealizados();
  return prisma.evento.findMany({
    where: { status: "ABERTO", dataEvento: { gt: new Date() } },
    orderBy: { dataEvento: "asc" }
  });
}

export async function getEventoPublico(id: number) {
  await atualizarEventosRealizados(id);
  return prisma.evento.findUnique({ where: { id } });
}

export async function listEventosAdmin() {
  await atualizarEventosRealizados();
  return prisma.evento.findMany({
    include: {
      _count: { select: { inscricoes: true } },
      inscricoes: {
        select: { nome: true },
        orderBy: { createdAt: "asc" }
      }
    },
    orderBy: { dataEvento: "desc" }
  });
}

export async function listInscricoesEvento(eventoId: number) {
  return prisma.inscricao.findMany({
    where: { eventoId },
    include: {
      usuario: { select: { id: true, nome: true, celular: true, email: true } }
    },
    orderBy: { createdAt: "asc" }
  });
}

export async function createEvento(input: {
  titulo: string;
  descricao: string | null;
  local: string | null;
  dataEvento: Date;
}) {
  return prisma.evento.create({
    data: { ...input, status: input.dataEvento <= new Date() ? "REALIZADO" : "ABERTO" }
  });
}

export async function cancelarEvento(id: number) {
  const agora = new Date();
  return prisma.evento.updateMany({
    where: { id, status: "ABERTO", dataEvento: { gt: agora } },
    data: { status: "CANCELADO", canceladoEm: agora }
  });
}

function normalizeNome(nome: string): string {
  return nome
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export async function inscreverParticipantes(
  eventoId: number,
  participantesInput: Array<{ nome: string; usuarioId: number | null }>
) {
  const evento = await getEventoPublico(eventoId);
  if (!evento) {
    return { status: "evento_nao_encontrado" as const };
  }

  const agora = new Date();
  if (evento.status !== "ABERTO" || evento.dataEvento <= agora) {
    return { status: "inscricoes_encerradas" as const };
  }

  const usuarioIds = participantesInput
    .map((participante) => participante.usuarioId)
    .filter((id): id is number => id !== null);
  const usuarios = usuarioIds.length > 0
    ? await prisma.usuario.findMany({ where: { id: { in: usuarioIds } } })
    : [];
  const usuariosPorId = new Map(usuarios.map((usuario) => [usuario.id, usuario]));

  if (usuarios.length !== new Set(usuarioIds).size) {
    return { status: "usuario_invalido" as const };
  }

  const participantes = participantesInput.map((participante) => {
    const usuario = participante.usuarioId ? usuariosPorId.get(participante.usuarioId) : null;
    const nome = (usuario?.nome ?? participante.nome).trim().replace(/\s+/g, " ");
    return {
      nome,
      nomeNormalizado: normalizeNome(nome),
      usuarioId: usuario?.id ?? null
    };
  });

  const resultado = await prisma.inscricao.createMany({
    data: participantes.map((participante) => ({ eventoId, ...participante })),
    skipDuplicates: true
  });

  return {
    status: "criadas" as const,
    quantidade: resultado.count,
    duplicadas: participantes.length - resultado.count
  };
}
