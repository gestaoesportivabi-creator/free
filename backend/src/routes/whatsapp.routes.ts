import { Router } from 'express';
import { whatsappController } from '../controllers/whatsapp.controller';

const router = Router();

router.get('/webhook', whatsappController.verificar);
router.post('/webhook', whatsappController.receber);

export default router;
