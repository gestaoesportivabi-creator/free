-- fase3_verificar.sql
-- Só leitura. Depois de fase3_contract.sql.

SELECT column_name, data_type, udt_name
FROM information_schema.columns
WHERE table_name = 'jogos' AND column_name IN ('status', 'status_v2');

-- status_v2 não pode mais existir. status tem de ser o enum jogo_status.
SELECT status, COUNT(*) FROM jogos GROUP BY 1 ORDER BY 1;

SELECT COUNT(*) AS nulos FROM jogos WHERE status IS NULL;
