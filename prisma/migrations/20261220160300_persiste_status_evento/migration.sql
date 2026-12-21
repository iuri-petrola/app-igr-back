CREATE TYPE "EventoStatus" AS ENUM ('ABERTO', 'REALIZADO', 'CANCELADO');
ALTER TABLE "eventos" ADD COLUMN "status" "EventoStatus" NOT NULL DEFAULT 'ABERTO';

UPDATE "eventos"
SET "status" = CASE
  WHEN "canceladoEm" IS NOT NULL THEN 'CANCELADO'::"EventoStatus"
  WHEN "dataEvento" <= CURRENT_TIMESTAMP THEN 'REALIZADO'::"EventoStatus"
  ELSE 'ABERTO'::"EventoStatus"
END;
