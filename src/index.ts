import cors from "cors";
import express from "express";
import { config } from "./config";
import { adminLogin } from "./controllers/admin/authController";
import { showContato } from "./controllers/contatoController";
import {
  cancelarEventoAdmin,
  createEventoAdmin,
  createInscricao,
  showEventoPublico,
  showEventosAdmin,
  showEventosPublicos,
  showInscricoesEventoAdmin
} from "./controllers/eventoController";
import { createFotoItem, deleteFotoItem, listFotos, updateFotoItem } from "./controllers/fotoController";
import {
  buscarMembrosPublicos,
  cadastrarMembro,
  cadastrarMembroAdmin,
  listarMembrosAdmin
} from "./controllers/membroController";
import { showPalavraDoDia } from "./controllers/palavraDoDiaController";
import { createPedidoItem, showPedidos } from "./controllers/pedidoController";
import { upload } from "./lib/upload";
import { requireAdmin } from "./middlewares/requireAdmin";

const app = express();

app.set("trust proxy", true);

app.use(cors({ origin: config.corsOrigin }));
app.use(express.json({ limit: "10mb" }));

app.get("/health", (_req, res) => {
  res.json({ status: `Ok API rodando na porta ${config.port}` });
});

app.use(config.uploadsPublicPath, express.static(config.uploadsDir));

// Rotas públicas.
app.get("/api/contato", showContato);
app.get("/api/eventos", showEventosPublicos);
app.get("/api/eventos/:id", showEventoPublico);
app.post("/api/eventos/:id/inscricoes", createInscricao);
app.get("/api/fotos", listFotos);
app.post("/api/pedidos", createPedidoItem);
app.post("/api/membros", cadastrarMembro);
app.get("/api/membros/busca", buscarMembrosPublicos);
app.get("/api/palavra-do-dia", showPalavraDoDia);

// Alterações na galeria exigem autenticação antes do upload.
app.post("/api/fotos", requireAdmin, upload.single("image"), createFotoItem);
app.put("/api/fotos/:id", requireAdmin, upload.single("image"), updateFotoItem);
app.delete("/api/fotos/:id", requireAdmin, deleteFotoItem);

// Área administrativa.
app.post("/api/admin/login", adminLogin);
app.get("/api/admin/pedidos", requireAdmin, showPedidos);
app.get("/api/admin/eventos", requireAdmin, showEventosAdmin);
app.post("/api/admin/eventos", requireAdmin, createEventoAdmin);
app.patch("/api/admin/eventos/:id/cancelamento", requireAdmin, cancelarEventoAdmin);
app.get("/api/admin/eventos/:id/inscricoes", requireAdmin, showInscricoesEventoAdmin);
app.get("/api/admin/membros", requireAdmin, listarMembrosAdmin);
app.post("/api/admin/membros", requireAdmin, cadastrarMembroAdmin);

app.listen(config.port, () => {
  console.log(`API rodando na porta ${config.port}`);
});
