# SQL revisável — `scout21_dialog_v6`

Não aplicar. O preview da Vercel usa o mesmo Postgres da produção.

- `scout21_dialog_v6_expand.sql` — expansão aditiva proposta para o app, se o Bruno autorizar.
- `scout21_dialog_v6_rollback.sql` — desfaz só essa tabela e o índice.

O `schema.sql` da homologação do Codex tem trava `current_database()='conta_hml'` e **não** deve ser aplicado em preview nem em produção.
