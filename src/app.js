import express from 'express';
import logger from './config/logger/winston.js'
import helmet from 'helmet';
import morgan from 'morgan';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import authRoute from './modules/routes/auth.route.js';
import arcjetmiddleware from './modules/middleware/security.js';


const clientUrl = process.env.client_url ;

const app = express();
app.use(helmet());
app.use(cors({
  origin:clientUrl,
}));
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('combined', { stream: { write: (message) => logger.info(message.trim()) } }));
app.use(arcjetmiddleware);

app.use('/api/v1/auth', authRoute);
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'success', timestamp: new Date().toISOString() ,uptime: process.uptime()});
});
app.get('/', (req, res) => {
  logger.info('Hello from API');
  res.status(200).send('hello from api ');
});


export default app;
 