# Root Dockerfile for deploying the DarziPlan Backend API service
FROM node:22-alpine

WORKDIR /app

COPY backend/package*.json ./
RUN npm ci --omit=dev

COPY backend/src ./src

EXPOSE 5000

CMD ["node", "src/server.js"]
