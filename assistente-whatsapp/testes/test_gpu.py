import json
import sys
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from gpu.callback import CallbackError, receber_callback
from gpu.constantes import CALLBACK_HEADER, GPU_MODELO, STATUS_FALLBACK, STATUS_PRONTO
from gpu.fallback import aplicar_fallback
from gpu.fila import FilaAnalises, FilaError, JobAnalise
from gpu.interface import AceiteGpu, PedidoGpu, WorkerIndisponivel
from gpu.modal_l4 import ClienteModalL4
from gpu.orcamento import OrcamentoTelefones, estimar_usd
from gpu.orquestrador import OrquestradorGpu
from gpu.transporte import RedeGpuProibida, TransporteRecusado

OPT_IN = datetime(2026, 12, 1, 12, 0, tzinfo=timezone.utc)
SEGREDO = "segredo-de-teste-nao-e-real"
TEL = "5548999000000"


class TransporteMock:
    def __init__(self, resposta=None, erro=None):
        self.resposta = {"aceito": True, "worker_job_id": "mock-1"} if resposta is None else resposta
        self.erro = erro
        self.chamadas = []

    def post(self, url, *, headers, json, timeout_s):
        self.chamadas.append(
            {"url": url, "headers": dict(headers), "json": dict(json), "timeout_s": timeout_s}
        )
        if self.erro is not None:
            raise self.erro
        return self.resposta


class WorkerMock:
    nome = "mock"

    def __init__(self, *, configurado=True, aceite=True, erro=None, ao_enviar=None):
        self._configurado = configurado
        self._aceite = aceite
        self._erro = erro
        self._ao_enviar = ao_enviar
        self.chamadas = []

    def configurado(self) -> bool:
        return self._configurado

    def enviar(self, pedido: PedidoGpu) -> AceiteGpu:
        self.chamadas.append(pedido)
        if self._erro is not None:
            raise self._erro
        if self._ao_enviar is not None:
            self._ao_enviar(pedido)
        if not self._aceite:
            return AceiteGpu(aceito=False, motivo="worker_recusou", provedor="mock")
        return AceiteGpu(aceito=True, worker_job_id="mock-" + pedido.job_id, provedor="mock")


def _job(**extra) -> JobAnalise:
    base = dict(
        job_id="j1",
        telefone=TEL,
        video_ref="local://a.mp4",
        duracao_s=14,
        arquivo_hash="hash-a",
        gpu_usd_estimado=0.03,
    )
    base.update(extra)
    return JobAnalise(**base)


class ModalL4ClienteTeste(unittest.TestCase):
    def test_sem_url_nao_esta_configurado(self):
        cliente = ClienteModalL4({})
        self.assertFalse(cliente.configurado())
        aceite = cliente.enviar(
            PedidoGpu("j1", TEL, "v.mp4", 14, "https://cb.local/j1")
        )
        self.assertFalse(aceite.aceito)
        self.assertEqual(aceite.motivo, "worker_desligado")
        self.assertEqual(aceite.gpu, GPU_MODELO)

    def test_transporte_padrao_recusa_rede(self):
        cliente = ClienteModalL4({"VIDEO_WORKER_URL": "https://modal.exemplo/l4"})
        with self.assertRaises(WorkerIndisponivel) as ctx:
            cliente.enviar(PedidoGpu("j1", TEL, "v.mp4", 14, "https://cb.local/j1"))
        self.assertIn("rede de GPU recusada", str(ctx.exception))

    def test_mock_recebe_pedido_l4_sem_vazar_token(self):
        mock = TransporteMock()
        cliente = ClienteModalL4(
            {
                "VIDEO_WORKER_URL": "https://modal.exemplo/l4",
                "VIDEO_WORKER_SECRET": SEGREDO,
                "MODAL_TOKEN_ID": "id-nao-pode-vazar",
                "MODAL_TOKEN_SECRET": "SEGREDO-MODAL-NAO-VAZA",
            },
            transporte=mock,
        )
        aceite = cliente.enviar(
            PedidoGpu("j1", TEL, "v.mp4", 14.0, "https://cb.local/j1", arquivo_hash="h1")
        )
        self.assertTrue(aceite.aceito)
        self.assertEqual(aceite.worker_job_id, "mock-1")
        self.assertEqual(len(mock.chamadas), 1)
        chamada = mock.chamadas[0]
        self.assertEqual(chamada["json"]["gpu"], "L4")
        self.assertEqual(chamada["json"]["provedor"], "modal")
        self.assertEqual(chamada["headers"][CALLBACK_HEADER], SEGREDO)
        ponto = json.dumps(cliente.ponto())
        self.assertNotIn("SEGREDO-MODAL-NAO-VAZA", ponto)
        self.assertNotIn("id-nao-pode-vazar", ponto)
        self.assertNotIn(SEGREDO, ponto)
        self.assertTrue(cliente.ponto()["token_modal_preenchido"])

    def test_worker_que_estoura_vira_indisponivel(self):
        mock = TransporteMock(erro=TimeoutError("prazo"))
        cliente = ClienteModalL4(
            {"VIDEO_WORKER_URL": "https://modal.exemplo/l4"},
            transporte=mock,
        )
        with self.assertRaises(WorkerIndisponivel):
            cliente.enviar(PedidoGpu("j1", TEL, "v.mp4", 14, "https://cb.local/j1"))

    def test_transporte_recusado_nao_abre_socket(self):
        with self.assertRaises(RedeGpuProibida):
            TransporteRecusado().post("https://x", headers={}, json={}, timeout_s=1)


class FilaGpuTeste(unittest.TestCase):
    def test_duplicata_por_id_e_por_hash_nao_cria_segundo_job(self):
        fila = FilaAnalises()
        primeiro, criado = fila.enfileirar(_job())
        self.assertTrue(criado)
        mesmo, criado = fila.enfileirar(_job())
        self.assertFalse(criado)
        self.assertEqual(mesmo.job_id, primeiro.job_id)
        outro, criado = fila.enfileirar(_job(job_id="j2", arquivo_hash="hash-a"))
        self.assertFalse(criado)
        self.assertEqual(outro.job_id, "j1")
        self.assertEqual(len(fila.listar()), 1)

    def test_um_job_por_telefone(self):
        fila = FilaAnalises()
        fila.enfileirar(_job())
        with self.assertRaises(FilaError) as ctx:
            fila.enfileirar(_job(job_id="j2", arquivo_hash="hash-b"))
        self.assertIn("ainda estou no anterior", str(ctx.exception))

    def test_terceiro_job_fica_na_fila_quando_dois_estao_em_voo(self):
        fila = FilaAnalises(paralelo_max=2)
        fila.enfileirar(_job(job_id="a", telefone="t1", arquivo_hash="h1"))
        fila.enfileirar(_job(job_id="b", telefone="t2", arquivo_hash="h2"))
        fila.enfileirar(_job(job_id="c", telefone="t3", arquivo_hash="h3"))
        fila.marcar_analisando("a")
        fila.marcar_analisando("b")
        self.assertIsNone(fila.proximo_para_disparar())
        self.assertEqual(fila.posicao("c"), 1)
        self.assertEqual(fila.obter("c").status, "na_fila")


class OrcamentoGpuTeste(unittest.TestCase):
    def test_estimativa_de_clipe_cabe_no_teto(self):
        usd = estimar_usd(60)
        self.assertGreater(usd, 0)
        self.assertLess(usd, 2.0)

    def test_reserva_segura_o_teto_de_dois_dolares(self):
        orc = OrcamentoTelefones()
        self.assertTrue(orc.reservar(TEL, 1.2))
        self.assertFalse(orc.cabe(TEL, 0.9))
        self.assertFalse(orc.reservar(TEL, 0.9))
        self.assertAlmostEqual(orc.comprometido(TEL), 1.2)

    def test_falha_libera_reserva_e_nao_soma_gasto(self):
        orc = OrcamentoTelefones()
        orc.reservar(TEL, 0.4)
        orc.liberar(TEL, 0.4)
        self.assertEqual(orc.gasto(TEL), 0.0)
        self.assertEqual(orc.reservado(TEL), 0.0)

    def test_confirmar_passa_reserva_para_gasto(self):
        orc = OrcamentoTelefones()
        orc.reservar(TEL, 0.4)
        orc.confirmar(TEL, 0.4, 0.3)
        self.assertAlmostEqual(orc.gasto(TEL), 0.3)
        self.assertEqual(orc.reservado(TEL), 0.0)


class CallbackGpuTeste(unittest.TestCase):
    def _pronto(self):
        fila = FilaAnalises()
        orc = OrcamentoTelefones()
        job = _job()
        fila.enfileirar(job)
        fila.marcar_analisando("j1", "w1")
        orc.reservar(TEL, job.gpu_usd_estimado)
        return fila, orc

    def test_sem_segredo_recusa(self):
        fila, orc = self._pronto()
        with self.assertRaises(CallbackError) as ctx:
            receber_callback(
                job_id="j1",
                headers={},
                corpo={"gpu_usd": 0.03},
                fila=fila,
                orcamento=orc,
                segredo=SEGREDO,
            )
        self.assertEqual(ctx.exception.status_http, 401)

    def test_callback_marca_pronto_e_confirma_custo(self):
        fila, orc = self._pronto()
        resposta = receber_callback(
            job_id="j1",
            headers={CALLBACK_HEADER: SEGREDO},
            corpo={"gpu_usd": 0.025, "metricas": {"ok": True}},
            fila=fila,
            orcamento=orc,
            segredo=SEGREDO,
        )
        self.assertEqual(resposta["status"], STATUS_PRONTO)
        self.assertTrue(resposta["consome_clipe"])
        self.assertAlmostEqual(orc.gasto(TEL), 0.025)
        self.assertEqual(fila.obter("j1").status, STATUS_PRONTO)

    def test_callback_repetido_e_idempotente(self):
        fila, orc = self._pronto()
        headers = {CALLBACK_HEADER: SEGREDO}
        receber_callback(
            job_id="j1",
            headers=headers,
            corpo={"gpu_usd": 0.02},
            fila=fila,
            orcamento=orc,
            segredo=SEGREDO,
        )
        segunda = receber_callback(
            job_id="j1",
            headers=headers,
            corpo={"gpu_usd": 0.99},
            fila=fila,
            orcamento=orc,
            segredo=SEGREDO,
        )
        self.assertTrue(segunda["idempotente"])
        self.assertAlmostEqual(orc.gasto(TEL), 0.02)

    def test_worker_falhou_nao_consome_nem_gasta(self):
        fila, orc = self._pronto()
        resposta = receber_callback(
            job_id="j1",
            headers={CALLBACK_HEADER: SEGREDO},
            corpo={"falhou": True, "erro": "oom"},
            fila=fila,
            orcamento=orc,
            segredo=SEGREDO,
        )
        self.assertEqual(resposta["status"], "falhou")
        self.assertFalse(resposta["consome_clipe"])
        self.assertEqual(orc.gasto(TEL), 0.0)
        self.assertEqual(orc.reservado(TEL), 0.0)


class FallbackGpuTeste(unittest.TestCase):
    def test_fallback_nao_inventa_numero(self):
        resultado = aplicar_fallback(job_id="j1", motivo="worker_nao_respondeu")
        self.assertEqual(resultado["hardware"], "cpu")
        self.assertFalse(resultado["gpu"])
        self.assertFalse(resultado["modal_usado"])
        self.assertFalse(resultado["kaggle_usado"])
        self.assertFalse(resultado["consome_clipe"])
        self.assertEqual(resultado["gpu_usd"], 0.0)
        self.assertEqual(resultado["jogadores"], [])
        self.assertIsNone(resultado["deteccoes"])
        self.assertFalse(resultado["inventou_numero"])
        self.assertIn("CPU", resultado["texto"])


class OrquestradorGpuTeste(unittest.IsolatedAsyncioTestCase):
    def _pedido(self, **extra):
        base = dict(
            job_id="j1",
            telefone=TEL,
            video_ref="local://a.mp4",
            duracao_s=14,
            arquivo_hash="hash-a",
            opted_in_at=OPT_IN,
            autorizou_imagem=True,
            agora=OPT_IN + timedelta(days=1),
        )
        base.update(extra)
        return base

    async def test_callback_mock_fecha_o_job(self):
        orq = OrquestradorGpu(WorkerMock(), timeout_s=1, segredo_callback=SEGREDO)

        def ao_enviar(pedido):
            orq.receber(
                pedido.job_id,
                {CALLBACK_HEADER: SEGREDO},
                {"gpu_usd": 0.02, "metricas": {"bola": None}},
            )

        orq.worker = WorkerMock(ao_enviar=ao_enviar)
        resultado = await orq.analisar(**self._pedido())
        self.assertEqual(resultado["status"], STATUS_PRONTO)
        self.assertEqual(resultado["clipes_prontos"], 1)
        self.assertAlmostEqual(resultado["gpu_usd_gasto"], 0.02)
        self.assertEqual(orq.disparos, 1)

    async def test_worker_mudo_cai_no_fallback(self):
        worker = WorkerMock()
        orq = OrquestradorGpu(worker, timeout_s=0.05, segredo_callback=SEGREDO)
        resultado = await orq.analisar(**self._pedido())
        self.assertEqual(resultado["status"], STATUS_FALLBACK)
        self.assertEqual(resultado["fallback"]["motivo"], "worker_nao_respondeu")
        self.assertFalse(resultado["fallback"]["gpu"])
        self.assertEqual(resultado["gpu_usd_gasto"], 0.0)
        self.assertEqual(orq.clipes_prontos.get(TEL, 0), 0)
        self.assertEqual(len(worker.chamadas), 1)

    async def test_worker_desligado_cai_no_fallback_sem_disparo(self):
        worker = WorkerMock(configurado=False)
        orq = OrquestradorGpu(worker, timeout_s=1, segredo_callback=SEGREDO)
        resultado = await orq.analisar(**self._pedido())
        self.assertEqual(resultado["status"], STATUS_FALLBACK)
        self.assertEqual(resultado["fallback"]["motivo"], "worker_desligado")
        self.assertEqual(worker.chamadas, [])
        self.assertEqual(orq.disparos, 0)

    async def test_rede_recusada_cai_no_fallback(self):
        cliente = ClienteModalL4({"VIDEO_WORKER_URL": "https://modal.exemplo/l4"})
        orq = OrquestradorGpu(cliente, timeout_s=1, segredo_callback=SEGREDO)
        resultado = await orq.analisar(**self._pedido())
        self.assertEqual(resultado["status"], STATUS_FALLBACK)
        self.assertEqual(resultado["fallback"]["motivo"], "worker_indisponivel")
        self.assertFalse(resultado["fallback"]["modal_usado"])

    async def test_job_duplicado_nao_dispara_segunda_gpu(self):
        orq = OrquestradorGpu(WorkerMock(), timeout_s=1, segredo_callback=SEGREDO)

        def ao_enviar(pedido):
            orq.receber(
                pedido.job_id,
                {CALLBACK_HEADER: SEGREDO},
                {"gpu_usd": 0.02},
            )

        worker = WorkerMock(ao_enviar=ao_enviar)
        orq.worker = worker
        primeiro = await orq.analisar(**self._pedido())
        segundo = await orq.analisar(**self._pedido())
        self.assertEqual(primeiro["status"], STATUS_PRONTO)
        self.assertTrue(segundo["duplicado"])
        self.assertEqual(len(worker.chamadas), 1)
        self.assertEqual(orq.disparos, 1)

    async def test_teto_de_dois_dolares_recusa_antes_do_worker(self):
        worker = WorkerMock()
        orc = OrcamentoTelefones()
        orc.reservar(TEL, 1.99)
        orc.confirmar(TEL, 1.99, 1.99)
        orq = OrquestradorGpu(
            worker, orcamento=orc, timeout_s=1, segredo_callback=SEGREDO
        )
        resultado = await orq.analisar(**self._pedido())
        self.assertFalse(resultado["aceito"])
        self.assertEqual(resultado["cota"]["motivo"], "teto_gpu")
        self.assertEqual(worker.chamadas, [])

    async def test_sem_opt_in_nao_chama_worker(self):
        worker = WorkerMock()
        orq = OrquestradorGpu(worker, timeout_s=1, segredo_callback=SEGREDO)
        resultado = await orq.analisar(**self._pedido(opted_in_at=None))
        self.assertFalse(resultado["aceito"])
        self.assertEqual(resultado["cota"]["motivo"], "sem_opt_in")
        self.assertEqual(worker.chamadas, [])

    async def test_cliente_modal_com_mock_completa_pelo_callback(self):
        mock = TransporteMock()
        cliente = ClienteModalL4(
            {
                "VIDEO_WORKER_URL": "https://modal.exemplo/l4",
                "VIDEO_WORKER_SECRET": SEGREDO,
            },
            transporte=mock,
        )
        orq = OrquestradorGpu(cliente, timeout_s=1, segredo_callback=SEGREDO)

        original = cliente.enviar

        def enviar_e_devolver(pedido):
            aceite = original(pedido)
            orq.receber(
                pedido.job_id,
                {CALLBACK_HEADER: SEGREDO},
                {"gpu_usd": 0.02, "provedor": "modal"},
            )
            return aceite

        cliente.enviar = enviar_e_devolver  # type: ignore[method-assign]
        resultado = await orq.analisar(**self._pedido())
        self.assertEqual(resultado["status"], STATUS_PRONTO)
        self.assertEqual(len(mock.chamadas), 1)
        self.assertEqual(mock.chamadas[0]["json"]["gpu"], "L4")
        self.assertNotIn(SEGREDO, json.dumps(resultado))


class EnvGpuSemSegredoTeste(unittest.TestCase):
    def test_exemplo_tem_variaveis_vazias_do_worker(self):
        caminho = Path(__file__).resolve().parents[1] / ".env.example"
        texto = caminho.read_text(encoding="utf-8")
        self.assertIn("VIDEO_WORKER_URL=", texto)
        self.assertIn("VIDEO_WORKER_SECRET=", texto)
        self.assertIn("MODAL_TOKEN_ID=", texto)
        self.assertIn("MODAL_TOKEN_SECRET=", texto)
        for linha in texto.splitlines():
            if linha.startswith("MODAL_") or linha.startswith("VIDEO_WORKER_"):
                _, valor = linha.split("=", 1)
                self.assertEqual(valor.strip(), "")


if __name__ == "__main__":
    unittest.main()
