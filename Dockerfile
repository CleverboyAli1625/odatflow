FROM node:22-bookworm-slim

WORKDIR /app

RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
COPY backend/prisma ./backend/prisma
RUN npm ci --fetch-retries=5 --fetch-timeout=300000

COPY . .
RUN npm run build

ENV NODE_ENV=production
ENV PORT=3000
ENV DATABASE_PATH=/app/data/odatflow.db

EXPOSE 3000
VOLUME ["/app/data"]

CMD ["npm", "start"]