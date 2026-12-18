import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import swaggerUi from 'swagger-ui-express';

import authRoutes from './routes/auth';
import userRoutes from './routes/users';
import communityRoutes from './routes/communities';
import eventRoutes from './routes/events';
import tagRoutes from './routes/tags';
import categoryRoutes from './routes/categories';
import wishlistRoutes from './routes/wishlist';
import tournamentRoutes from './routes/tournaments';
import { errorHandler } from './lib/errorHandler';
import { openApiDocument } from './lib/openapi';

const app = express();
const PORT = parseInt(process.env.PORT || '4000', 10);

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(morgan('dev'));

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.get('/openapi.json', (req, res) => {
  res.json(openApiDocument);
});

app.use('/docs', swaggerUi.serve, swaggerUi.setup(openApiDocument, { explorer: true }));

app.use('/auth', authRoutes);
app.use('/users', userRoutes);
app.use('/communities', communityRoutes);
app.use('/events', eventRoutes);
app.use('/tags', tagRoutes);
app.use('/categories', categoryRoutes);
app.use('/wishlist', wishlistRoutes);
app.use('/tournaments', tournamentRoutes);

app.use(errorHandler);

app.listen(PORT, '0.0.0.0', () => {
  console.log(`KRIS Community API running on http://0.0.0.0:${PORT}`);
  console.log(`Swagger docs: http://0.0.0.0:${PORT}/docs`);
});
