# Assistente WhatsApp Scout

MVP técnico neste repositório. A análise roda neste workspace. O resultado fica num JSON consultável. O contrato do detector (`scout21.detector.v1`) entra aqui e vira anotação pelo conversor do backend. Nada é gravado no banco. Nada entra no scout sem revisão humana.

O contexto do produto está em `docs/assistente-whatsapp-scout.md`. Os PRs #38, #39 e #41 continuam abertos; este módulo não os reescreve.

```bash
cd assistente-whatsapp
python3 consultar.py exemplos/joinville-jaragua.saida.v1.json
python3 consultar.py exemplos/joinville-jaragua.saida.v1.json --chave rastreios
python3 consultar.py exemplos/joinville-jaragua.saida.v1.json --formato csv
python3 integrar.py exemplos/detector-entrega.fixture.v1.json --out /tmp/scout-integracao
python3 -m pip install -r requirements.txt
python3 pdf_relatorio.py exemplos/joinville-jaragua.saida.v1.json --out exemplos/joinville-jaragua.relatorio.v1.pdf
python3 -m unittest discover -s testes -v
```

O PDF usa o logo, o fundo `#09090b`, o ciano `#00f0ff` e o branco do produto. Campo que a corrida não mediu aparece como `não medido`. Zero só entra quando foi medido.

O exemplo versionado é a corrida do dia 5 (Joinville x Jaraguá), só com os números já conhecidos. A fixture do detector é sintética, para o contrato. Corridas novas vão para `resultados/<id>/`. Essa pasta não entra no git.

Defaults da experiência (plano do PR #38): 7 dias a partir do opt-in, 3 clipes de 60 s, teto de US$ 2 de GPU por telefone, oferta no dia 8 (R$ 49/jogo ou R$ 149/mês). O bot não cobra. A conta do app continua 30 dias. O (48) 99148-6176 permanece humano. Cloud API em número novo.

Kaggle é o acesso de GPU que o Bruno preenche depois. O ponto de configuração é `.env.example`, sem segredo. Login não está implementado. Sem as três variáveis, a corrida fica na CPU daqui.

O corte de vídeo e áudio proposto está em `corte.py`. O jogo do dia 5 não é reprocessado.

Posse, quando publicada, vai em `jogos.lineup` (`possessionSecondsWith` / `possessionSecondsWithout`, `possessionSource: "video"`). Não se recria coluna da migration 015. `clockSnapshot` não se mexe. Coleta existente não é sobrescrita. Passe fica fora do MVP.
