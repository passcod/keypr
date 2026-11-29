FROM node:24.22.3-alpine
WORKDIR /app
COPY package.json server.mjs app.mjs ./
COPY public/ public/
ENV NODE_ENV=production DATA_DIR=/data PORT=8080
EXPOSE 8080
CMD ["node", "server.mjs"]
