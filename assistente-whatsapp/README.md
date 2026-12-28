# Assistente WhatsApp Scout

Começo do módulo. A análise roda neste workspace. O resultado fica num JSON consultável. O contexto do produto está em `docs/assistente-whatsapp-scout.md`.

```bash
cd assistente-whatsapp
python3 consultar.py exemplos/joinville-jaragua.saida.v1.json
python3 consultar.py exemplos/joinville-jaragua.saida.v1.json --chave rastreios
python3 consultar.py exemplos/joinville-jaragua.saida.v1.json --formato csv
python3 -m unittest discover -s testes -v
```

O exemplo versionado é a corrida do dia 5 (Joinville x Jaraguá), só com os números já conhecidos. Corridas novas vão para `resultados/<id>/saida.v1.json`. Essa pasta não entra no git. O formato é `formato/saida.v1.schema.json`.

Kaggle é o acesso de GPU que o Bruno preenche depois. O ponto de configuração é `.env.example` (`KAGGLE_USERNAME`, `KAGGLE_KEY`, `KAGGLE_KERNEL_SLUG`), sem segredo. Copie para `.env`. Login não está implementado. Sem as três variáveis, a corrida fica na CPU daqui, e o arquivo volta para `resultados/`.

O corte de vídeo e áudio proposto está em `corte.py`: silêncio / fronteira de fala. O jogo do dia 5 não é reprocessado.
