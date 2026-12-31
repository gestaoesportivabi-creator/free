-- NÃO APLICAR por agente. Rollback da expansão scout21_dialog_v6.
-- Só depois de o Bruno ter aplicado o expand e decidir voltar.
-- Não mexe em users, equipes, jogos, clockSnapshot nem scout_subscriptions.

DROP INDEX IF EXISTS scout21_dialog_list_v6;
DROP TABLE IF EXISTS scout21_dialog_v6;
