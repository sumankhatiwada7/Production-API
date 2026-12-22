import express from 'express';
import logger from './config/logger/winston.js'
import helmet from 'helmet';
import morgan from 'morgan';
import cors from 'cors';
import cookieParser from 'cookie-parser';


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


app.get('/', (req, res) => {
  logger.info('Hello from API');
  res.status(200).send('hello from api ');
});

export default app;
 