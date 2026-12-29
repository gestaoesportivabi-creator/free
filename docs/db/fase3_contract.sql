-- fase3_contract.sql
-- Fase 3. SÓ depois do deploy estável da fase 2, com o código lendo e gravando status_v2.
-- Remove o varchar legado. O app antigo que grava disponivel/em_andamento/encerrado
-- deixa de conseguir gravar. Não aplicar com o app atual no ar.
--
-- Lock: DROP TRIGGER é curto. DROP COLUMN status pede ACCESS EXCLUSIVE em jogos
-- e reescreve só o catálogo nas versões atuais; ainda assim segura a tabela.
-- RENAME status_v2 -> status também é ACCESS EXCLUSIVE curto.
-- Tempo estimado: segundos. Fazer em janela, com o código novo já estável.
-- NÃO aplicar daqui.

BEGIN;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM jogos WHERE status_v2 IS NULL) THEN
    RAISE EXCEPTION 'fase3: ainda há jogos.status_v2 nulo. Não contrair.';
  END IF;
END $$;

DROP TRIGGER IF EXISTS jogos_status_v2_from_legacy ON jogos;
DROP FUNCTION IF EXISTS jogos_status_v2_from_legacy();

ALTER TABLE jogos DROP COLUMN status;
ALTER TABLE jogos RENAME COLUMN status_v2 TO status;
ALTER TABLE jogos
  ALTER COLUMN status SET DEFAULT 'AGENDADA'::jogo_status,
  ALTER COLUMN status SET NOT NULL;

DROP INDEX IF EXISTS jogos_equipe_id_status_v2_idx;
CREATE INDEX IF NOT EXISTS jogos_equipe_id_status_idx
  ON jogos (equipe_id, status);

COMMIT;
