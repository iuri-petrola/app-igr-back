import { Request, Response } from "express";
import { config } from "../config";
import {
  cancelarEvento,
  createEvento,
  getEventoPublico,
  inscreverParticipantes,
  listEventosAdmin,
  listEventosPublicos,
  listInscricoesEvento
} from "../services/eventoService";

function parseId(value: string): number | null {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}
function parseDate(value: unknown): Date | null {
  if (typeof value !== "string" || !value.trim()) {
    return null;
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export async function showEventosPublicos(_req: Request, res: Response) {
  try {
    return res.json(await listEventosPublicos());
  } catch (_error) {
    return res.status(500).json({ error: "Erro ao carregar eventos" });
  }
}

export async function showEventoPublico(req: Request, res: Response) {
  const id = parseId(req.params.id);
  if (!id) {
    return res.status(400).json({ error: "ID invalido" });
  }

  try {
    const evento = await getEventoPublico(id);
    return evento ? res.json(evento) : res.status(404).json({ error: "Evento nao encontrado" });
  } catch (_error) {
    return res.status(500).json({ error: "Erro ao carregar evento" });
  }
}

export async function createInscricao(req: Request, res: Response) {
  const eventoId = parseId(req.params.id);
  const participantes = Array.isArray(req.body?.participantes)
    ? req.body.participantes.filter((participante: unknown) => {
        if (!participante || typeof participante !== "object") {
          return false;
        }
        const item = participante as { nome?: unknown };
        return typeof item.nome === "string" && !!item.nome.trim();
      }) as Array<{ nome: string; usuarioId?: unknown }>
    : [];

  if (!eventoId || participantes.length === 0 || participantes.length > 20) {
    return res.status(400).json({ error: "Informe entre 1 e 20 participantes" });
  }
  if (participantes.some((participante) => participante.nome.trim().length < 2 || participante.nome.trim().length > 120)) {
    return res.status(400).json({ error: "Cada nome deve ter entre 2 e 120 caracteres" });
  }

  const participantesValidos = participantes.map((participante) => ({
    nome: participante.nome,
    usuarioId: Number.isInteger(participante.usuarioId) && Number(participante.usuarioId) > 0
      ? Number(participante.usuarioId)
      : null
  }));

  try {
    const result = await inscreverParticipantes(eventoId, participantesValidos);

    if (result.status === "evento_nao_encontrado") {
      return res.status(404).json({ error: "Evento nao encontrado" });
    }
    if (result.status === "inscricoes_encerradas") {
      return res.status(409).json({ error: "As inscricoes para este evento estao encerradas" });
    }
    if (result.status === "usuario_invalido") {
      return res.status(400).json({ error: "Um dos usuarios selecionados nao foi encontrado" });
    }
    if (result.quantidade === 0) {
      return res.status(409).json({ error: "Todos os nomes informados ja estao inscritos" });
    }
    return res.status(201).json({
      message: result.quantidade === 1
        ? "Inscricao realizada com sucesso"
        : `${result.quantidade} inscricoes realizadas com sucesso`,
      quantidade: result.quantidade,
      duplicadas: result.duplicadas
    });
  } catch (_error) {
    return res.status(500).json({ error: "Erro ao realizar inscricao" });
  }
}

export async function showEventosAdmin(_req: Request, res: Response) {
  try {
    const eventos = await listEventosAdmin();
    return res.json(eventos.map((evento) => ({
      ...evento,
      linkInscricao: `${config.frontendBaseUrl}/eventos/${evento.id}/inscricao`
    })));
  } catch (_error) {
    return res.status(500).json({ error: "Erro ao carregar eventos" });
  }
}

export async function cancelarEventoAdmin(req: Request, res: Response) {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: "Evento inválido." });

  try {
    const { count } = await cancelarEvento(id);
    if (count) return res.sendStatus(204);
    if (!(await getEventoPublico(id))) return res.status(404).json({ error: "Evento não encontrado." });
    return res.status(409).json({ error: "Somente eventos em aberto podem ser cancelados." });
  } catch {
    return res.status(500).json({ error: "Não foi possível cancelar o evento." });
  }
}

export async function createEventoAdmin(req: Request, res: Response) {
  const { titulo, descricao, local, dataEvento } = req.body as Record<string, unknown>;
  const data = parseDate(dataEvento);

  if (typeof titulo !== "string" || !titulo.trim() || !data) {
    return res.status(400).json({ error: "Campos obrigatorios: titulo e data do evento" });
  }

  try {
    const evento = await createEvento({
      titulo: titulo.trim(),
      descricao: typeof descricao === "string" && descricao.trim() ? descricao.trim() : null,
      local: typeof local === "string" && local.trim() ? local.trim() : null,
      dataEvento: data
    });
    return res.status(201).json(evento);
  } catch (_error) {
    return res.status(500).json({ error: "Erro ao criar evento" });
  }
}

export async function showInscricoesEventoAdmin(req: Request, res: Response) {
  const eventoId = parseId(req.params.id);
  if (!eventoId) {
    return res.status(400).json({ error: "Evento invalido" });
  }

  try {
    const evento = await getEventoPublico(eventoId);
    if (!evento) {
      return res.status(404).json({ error: "Evento nao encontrado" });
    }

    return res.json(await listInscricoesEvento(eventoId));
  } catch (_error) {
    return res.status(500).json({ error: "Erro ao carregar inscritos" });
  }
}
