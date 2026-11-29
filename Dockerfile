FROM node:22-bookworm-slim

WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY .actor ./.actor
COPY src ./src
RUN mkdir -p /app/storage && chown -R node:node /app/storage

ENV NODE_ENV=production
EXPOSE 3000
USER node
CMD ["node", "src/main.js"]
