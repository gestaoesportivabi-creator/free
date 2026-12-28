# Onde mora o resultado

Cada corrida neste workspace grava um arquivo:

```text
assistente-whatsapp/resultados/<id>/saida.v1.json
```

`<id>` é o identificador da corrida. O arquivo segue `formato/saida.v1.schema.json`. A pasta `resultados/` não entra no git: vídeo e saída grande ficam no workspace, não no chat e não num notebook que se perde ao fechar.

O que já deu para recuperar da corrida do dia 5 está versionado, porque aquela saída não ficava consultável:

```text
assistente-whatsapp/exemplos/joinville-jaragua.saida.v1.json
```

Os dois caminhos se leem com o mesmo comando, a partir desta pasta:

```bash
python3 consultar.py exemplos/joinville-jaragua.saida.v1.json
python3 consultar.py exemplos/joinville-jaragua.saida.v1.json --chave rastreios
python3 consultar.py resultados/<id>/saida.v1.json --chave bola
```

Quando uma corrida produzir o JSON `scout21.detector.v1` do PR #39, ele fica ao lado, em `resultados/<id>/detector-entrega.v1.json`. A corrida do dia 5 não entregou esse arquivo.
