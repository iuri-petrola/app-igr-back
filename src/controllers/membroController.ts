import { Prisma } from "@prisma/client";
import { Request, Response } from "express";
import { normalizeCelular } from "../lib/celular";
import { criarMembro, listarMembros, buscarMembrosPorNome } from "../services/membroService";

export async function cadastrarMembro(req: Request, res: Response) {
  const nome = typeof req.body?.nome === "string" ? req.body.nome.trim() : "";
  const input: unknown = req.body?.celular;
  const celular = typeof input === "string" && /^[+\d() -]{1,30}$/.test(input)
    ? normalizeCelular(input)
    : null;

  if (!nome || nome.length > 120 || !celular) {
    return res.status(400).json({ error: "Informe um nome de até 120 caracteres e um celular válido com DDD." });
  }

  try {
    await criarMembro({ nome, celular, email: null });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return res.status(409).json({ error: "Este celular já está cadastrado." });
    }
    return res.status(500).json({ error: "Não foi possível concluir o cadastro." });
  }

  return res.json({ message: "Cadastro recebido." });
}

export async function buscarMembrosPublicos(req: Request, res: Response) {
  const nome = typeof req.query.nome === "string" ? req.query.nome.trim() : "";
  if (nome.length < 3) {
    return res.json([]);
  }

  try {
    return res.json(await buscarMembrosPorNome(nome.slice(0, 80)));
  } catch (_error) {
    return res.status(500).json({ error: "Erro ao pesquisar usuarios" });
  }
}

export async function listarMembrosAdmin(_req: Request, res: Response) {
  try {
    return res.json(await listarMembros());
  } catch (_error) {
    return res.status(500).json({ error: "Erro ao carregar membros" });
  }
}

export async function cadastrarMembroAdmin(req: Request, res: Response) {
  const { nome, celular: celularInput, email } = req.body as Record<string, unknown>;
  const celular = normalizeCelular(String(celularInput ?? ""));

  if (typeof nome !== "string" || !nome.trim() || !celular) {
    return res.status(400).json({ error: "Informe nome e celular valido com DDD" });
  }

  try {
    const usuario = await criarMembro({
      nome: nome.trim(),
      celular,
      email: typeof email === "string" && email.trim() ? email.trim() : null
    });
    return res.status(201).json(usuario);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return res.status(409).json({ error: "Este celular ja esta cadastrado" });
    }
    return res.status(500).json({ error: "Erro ao cadastrar membro" });
  }
}
